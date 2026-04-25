import { TokenType } from './Lexer';
import type { Token } from './Lexer';
import { SymbolTable } from './SymbolTable';

export interface SyntaxError {
  line: number;
  message: string;
  suggestion: string;
}

export interface ASTNode {
  name: string;
  children: ASTNode[];
}

export class Parser {
  private tokens: Token[];
  private pos: number = 0;
  private errors: SyntaxError[] = [];
  private symbolTable: SymbolTable;

  private ast: ASTNode = { name: 'Program', children: [] };

  constructor(tokens: Token[], symbolTable: SymbolTable) {
    this.tokens = tokens;
    this.symbolTable = symbolTable;
  }

  public parse(): { errors: SyntaxError[], ast: ASTNode } {
    while (this.pos < this.tokens.length && this.tokens[this.pos].type !== TokenType.EOF) {
      const node = this.parseDeclarationOrFunction();
      if (node) this.ast.children.push(node);
    }
    return { errors: this.errors, ast: this.ast };
  }

  private parseDeclarationOrFunction(): ASTNode | null {
    const token = this.peek();
    
    if (token.value === '#') {
       this.consume(); // #
       this.consume(); // include
       if (this.peek().value === '<') {
          this.consume();
          while(this.peek().value !== '>' && this.peek().type !== TokenType.EOF) this.consume();
          if (this.peek().value === '>') this.consume();
          else this.addError('Missing angular bracket \'>\'', 'Add \'>\' to close the header include');
       }
       return { name: 'Preprocessor', children: [] };
    }

    if (token.type === TokenType.KEYWORD && ['int', 'float', 'char', 'void'].includes(token.value)) {
      const type = this.consume().value;
      const idToken = this.peek();
      
      if (idToken.type === TokenType.IDENTIFIER) {
        const name = this.consume().value;
        
        if (this.peek().value === '(') {
          return this.parseFunctionDefinition(type, name);
        } else {
          return this.parseVariableDeclaration(type, name);
        }
      } else {
        this.addError('Expected identifier after type', `Add a variable or function name after '${type}'`);
        this.consume();
        return null;
      }
    } else {
      this.addError(`Unexpected token '${token.value}'`, 'Check your syntax');
      this.consume();
      return null;
    }
  }

  private parseFunctionDefinition(type: string, name: string): ASTNode {
    const node: ASTNode = { name: `Function: ${name}`, children: [] };
    this.consume(); // (
    this.parseParameters();
    
    if (this.peek().value === ')') {
      this.consume();
    } else {
      this.addError('Unmatched parenthesis \')\'', 'Add \')\' to close the parameter list');
    }

    if (this.peek().value === '{') {
      this.consume();
      node.children = this.parseBlock();
      if (this.peek().value === '}') {
        this.consume();
      } else {
        this.addError('Missing closing bracket \'}\'', `Add '}' to close the function '${name}'`);
      }
    } else {
      this.addError('Expected \'{\'', `Add '{' to start the function body for '${name}'`);
    }
    return node;
  }

  private parseVariableDeclaration(type: string, name: string): ASTNode {
    this.symbolTable.add(name, type, 'global', this.tokens[this.pos - 1].line);
    
    if (this.peek().value === '=') {
      this.consume();
      this.parseExpression();
    }

    if (this.peek().value === ';') {
      this.consume();
    } else {
      this.addError('Missing semicolon after declaration', `Add ';' after '${name}' declaration`);
    }
    return { name: `VarDecl: ${name}`, children: [] };
  }

  private parseBlock(): ASTNode[] {
    const children: ASTNode[] = [];
    while (this.peek().value !== '}' && this.peek().type !== TokenType.EOF) {
      const node = this.parseStatement();
      if (node) children.push(node);
    }
    return children;
  }

  private parseStatement(): ASTNode | null {
    const token = this.peek();

    if (token.type === TokenType.KEYWORD) {
      switch (token.value) {
        case 'if':
          return this.parseIfStatement();
        case 'while':
          return this.parseWhileStatement();
        case 'for':
          return this.parseForStatement();
        case 'return':
          this.consume();
          this.parseExpression();
          this.expectSemicolon();
          return { name: 'Return', children: [] };
        case 'int':
        case 'float':
        case 'char':
          const type = this.consume().value;
          const name = this.consume().value;
          return this.parseVariableDeclaration(type, name);
        case 'printf':
          return this.parsePrintf();
        default:
          this.consume();
          return null;
      }
    } else if (token.type === TokenType.IDENTIFIER) {
      const name = this.consume().value;
      if (!this.symbolTable.has(name)) {
        this.addError(`Undeclared variable '${name}'`, `Declare variable '${name}' before using it`);
      }
      
      if (this.peek().value === '=') {
        this.consume();
        this.parseExpression();
        this.expectSemicolon();
        return { name: `Assignment: ${name}`, children: [] };
      } else if (this.peek().value === '(') {
        this.parseFunctionCall();
        this.expectSemicolon();
        return { name: `Call: ${name}`, children: [] };
      } else {
        this.consume();
        return null;
      }
    } else {
      this.consume();
      return null;
    }
  }

  private parseIfStatement(): ASTNode {
    const node: ASTNode = { name: 'If', children: [] };
    this.consume(); // if
    this.expect('(', 'Expected \'(\' after \'if\'');
    this.parseExpression();
    this.expect(')', 'Unmatched parenthesis \')\' after condition');
    
    if (this.peek().value === '{') {
      this.consume();
      node.children = this.parseBlock();
      this.expect('}', 'Missing closing bracket \'}\' for \'if\' block');
    } else {
      const stmt = this.parseStatement();
      if (stmt) node.children.push(stmt);
    }

    if (this.peek().value === 'else') {
      this.consume();
      const elseNode: ASTNode = { name: 'Else', children: [] };
      if (this.peek().value === '{') {
        this.consume();
        elseNode.children = this.parseBlock();
        this.expect('}', 'Missing closing bracket \'}\' for \'else\' block');
      } else {
        const stmt = this.parseStatement();
        if (stmt) elseNode.children.push(stmt);
      }
      node.children.push(elseNode);
    }
    return node;
  }

  private parseWhileStatement(): ASTNode {
    const node: ASTNode = { name: 'While', children: [] };
    this.consume(); // while
    this.expect('(', 'Expected \'(\' after \'while\'');
    this.parseExpression();
    this.expect(')', 'Unmatched parenthesis \')\' after condition');
    this.expect('{', 'Expected \'{\' to start \'while\' body');
    node.children = this.parseBlock();
    this.expect('}', 'Missing closing bracket \'}\' for \'while\' block');
    return node;
  }

  private parseForStatement(): ASTNode {
    const node: ASTNode = { name: 'For', children: [] };
    this.consume(); // for
    this.expect('(', 'Expected \'(\' after \'for\'');
    while(this.peek().value !== ')' && this.peek().type !== TokenType.EOF) this.consume();
    this.expect(')', 'Unmatched parenthesis \')\' for \'for\' loop');
    this.expect('{', 'Expected \'{\' to start \'for\' body');
    node.children = this.parseBlock();
    this.expect('}', 'Missing closing bracket \'}\' for \'for\' block');
    return node;
  }

  private parsePrintf(): ASTNode {
    this.consume(); // printf
    this.expect('(', 'Expected \'(\' after \'printf\'');
    this.consume(); // format string
    if (this.peek().value === ',') {
      this.consume();
      this.parseExpression();
    }
    this.expect(')', 'Unmatched parenthesis \')\' for \'printf\'');
    this.expectSemicolon();
    return { name: 'Printf', children: [] };
  }

  private parseParameters() {
    while (this.peek().value !== ')' && this.peek().type !== TokenType.EOF) {
      if (this.peek().type === TokenType.KEYWORD) {
        this.consume(); // type
        if (this.peek().type === TokenType.IDENTIFIER) {
          this.consume(); // name
        }
      } else if (this.peek().value === ',') {
        this.consume();
      } else {
        break;
      }
    }
  }

  private parseFunctionCall() {
    this.consume(); // (
    while(this.peek().value !== ')' && this.peek().type !== TokenType.EOF) this.consume();
    this.expect(')', 'Unmatched parenthesis \')\' for function call');
  }

  private parseExpression() {
    // Very simplified expression parser
    while (![';', ')', '}', ']', ',', '{'].includes(this.peek().value) && this.peek().type !== TokenType.EOF) {
      this.consume();
    }
  }

  private expect(val: string, msg: string) {
    if (this.peek().value === val) {
      this.consume();
    } else {
      this.addError(msg, `Add '${val}' here`);
    }
  }

  private expectSemicolon() {
    if (this.peek().value === ';') {
      this.consume();
    } else {
      this.addError('Missing semicolon \';\'', 'Add \';\' at the end of the statement');
    }
  }

  private peek(): Token {
    return this.tokens[this.pos] || { type: TokenType.EOF, value: '', line: 0, column: 0 };
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  private addError(message: string, suggestion: string) {
    const token = this.tokens[this.pos - 1] || this.peek();
    // Avoid duplicate errors on the same line if possible (optional)
    this.errors.push({
      line: token.line,
      message,
      suggestion
    });
  }
}
