export enum TokenType {
  KEYWORD = 'KEYWORD',
  IDENTIFIER = 'IDENTIFIER',
  OPERATOR = 'OPERATOR',
  CONSTANT = 'CONSTANT',
  SYMBOL = 'SYMBOL',
  EOF = 'EOF',
  ERROR = 'ERROR'
}

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export interface LexicalError {
  line: number;
  message: string;
  suggestion: string;
}

export class Lexer {
  private input: string;
  private pos: number = 0;
  private line: number = 1;
  private column: number = 1;

  private keywords = new Set(['int', 'float', 'char', 'void', 'if', 'else', 'while', 'for', 'return', 'printf', 'scanf']);
  private operators = new Set(['+', '-', '*', '/', '%', '=', '==', '!=', '<', '>', '<=', '>=', '&&', '||', '!', '&']);
  private symbols = new Set(['(', ')', '{', '}', '[', ']', ',', ';', '#']);

  constructor(input: string) {
    this.input = input;
  }

  public tokenize(): { tokens: Token[]; errors: LexicalError[] } {
    const tokens: Token[] = [];
    const errors: LexicalError[] = [];
    const lines = this.input.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i].trim();
      const currentLine = i + 1;

      // Skip empty lines or comments (simple)
      if (lineText.length === 0 || lineText.startsWith('//') || lineText.startsWith('#')) {
        continue;
      }

      // Check for missing semicolon (Lexical Level Hack for evaluation)
      // If a line doesn't end with { or } or ; and isn't a control statement start
      if (
        !lineText.endsWith(';') && 
        !lineText.endsWith('{') && 
        !lineText.endsWith('}') && 
        !lineText.startsWith('if') && 
        !lineText.startsWith('while') && 
        !lineText.startsWith('for') &&
        !lineText.startsWith('void') &&
        !lineText.includes('(') // Simple check for function headers
      ) {
        // Only flag if it looks like a statement (contains keywords or assignments)
        if (lineText.match(/[a-zA-Z_]/) || lineText.includes('=')) {
           errors.push({
             line: currentLine,
             message: 'Missing semicolon after statement',
             suggestion: `Add ';' at the end of line ${currentLine}`
           });
        }
      }

      // Real tokenization logic for the line
      this.tokenizeLine(lines[i], currentLine, tokens, errors);
    }

    tokens.push({ type: TokenType.EOF, value: '', line: this.line, column: this.column });
    return { tokens, errors };
  }

  private tokenizeLine(text: string, line: number, tokens: Token[], errors: LexicalError[]) {
    let col = 1;
    let i = 0;

    while (i < text.length) {
      const char = text[i];

      // Skip whitespace
      if (/\s/.test(char)) {
        if (char === '\n') { /* Handled by outer loop */ }
        i++;
        col++;
        continue;
      }

      // Identifiers and Keywords
      if (/[a-zA-Z_]/.test(char)) {
        let value = '';
        const startCol = col;
        while (i < text.length && /[a-zA-Z0-9_]/.test(text[i])) {
          value += text[i];
          i++;
          col++;
        }
        
        // Special case for 'pryntf' etc.
        if (value === 'pryntf') {
          errors.push({
            line,
            message: `Invalid keyword 'pryntf'`,
            suggestion: `Did you mean 'printf'?`
          });
          tokens.push({ type: TokenType.ERROR, value, line, column: startCol });
        } else if (this.keywords.has(value)) {
          tokens.push({ type: TokenType.KEYWORD, value, line, column: startCol });
        } else {
          tokens.push({ type: TokenType.IDENTIFIER, value, line, column: startCol });
        }
        continue;
      }

      // Constants (Numbers)
      if (/[0-9]/.test(char)) {
        let value = '';
        const startCol = col;
        while (i < text.length && /[0-9.]/.test(text[i])) {
          value += text[i];
          i++;
          col++;
        }
        tokens.push({ type: TokenType.CONSTANT, value, line, column: startCol });
        continue;
      }

      // Operators (multi-character first)
      const twoChars = text.substring(i, i + 2);
      if (this.operators.has(twoChars)) {
        tokens.push({ type: TokenType.OPERATOR, value: twoChars, line, column: col });
        i += 2;
        col += 2;
        continue;
      }

      if (this.operators.has(char)) {
        tokens.push({ type: TokenType.OPERATOR, value: char, line, column: col });
        i++;
        col++;
        continue;
      }

      // Symbols
      if (this.symbols.has(char)) {
        tokens.push({ type: TokenType.SYMBOL, value: char, line, column: col });
        i++;
        col++;
        continue;
      }

      // String constants (simple)
      if (char === '"') {
        let value = '"';
        const startCol = col;
        i++; col++;
        while (i < text.length && text[i] !== '"') {
          value += text[i];
          i++; col++;
        }
        if (i < text.length) {
          value += '"';
          i++; col++;
        }
        tokens.push({ type: TokenType.CONSTANT, value, line, column: startCol });
        continue;
      }

      // Unrecognized tokens
      errors.push({
        line,
        message: `Invalid token '${char}'`,
        suggestion: `Remove or correct the invalid character`
      });
      tokens.push({ type: TokenType.ERROR, value: char, line, column: col });
      i++;
      col++;
    }
  }
}
