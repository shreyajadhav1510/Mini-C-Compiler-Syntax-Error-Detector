import React, { useState, useEffect } from 'react';
import { Lexer } from './compiler/Lexer';
import type { Token, LexicalError } from './compiler/Lexer';
import { Parser } from './compiler/Parser';
import type { SyntaxError } from './compiler/Parser';
import { SymbolTable } from './compiler/SymbolTable';
import type { SymbolEntry } from './compiler/SymbolTable';
import { 
  AlertCircle, 
  CheckCircle2, 
  Code2, 
  List, 
  Database,
  Play
} from 'lucide-react';

const DEFAULT_CODE = `#include <stdio.h>

int isPrime(int n) {
    if (n <= 1) return 0;
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) return 0;
    }
    return 1;
}

void generatePrimes(int n) {
    printf("Prime numbers between 2 and %d:\\n", n);
    for (int i = 2; i <= n; i++) {
        if (isPrime(i)) {
            printf("%d ", i);
        }
    }
}

int main() {
    int n = 20;
    generatePrimes(n);
    return 0;
}
`;

export default function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [symbolTable, setSymbols] = useState<SymbolEntry[]>([]);
  const [errors, setErrors] = useState<(LexicalError | SyntaxError)[]>([]);
  const [isAnalyzed, setIsAnalyzed] = useState(false);

  const analyzeCode = () => {
    const lexer = new Lexer(code);
    const { tokens: lexTokens, errors: lexErrors } = lexer.tokenize();
    
    const symbolTableInstance = new SymbolTable();
    const parser = new Parser(lexTokens, symbolTableInstance);
    const { errors: syntaxErrors } = parser.parse();

    setTokens(lexTokens.filter(t => t.type !== 'EOF'));
    setSymbols(symbolTableInstance.getAll());
    setErrors([...lexErrors, ...syntaxErrors]);
    setIsAnalyzed(true);
  };

  useEffect(() => {
    analyzeCode();
  }, []);

  return (
    <div className="container">
      <header>
        <h1 className="flex items-center gap-2">
          <Code2 size={28} className="text-white" />
          C Syntax Analyzer
        </h1>
        <p className="subtitle">Lexical and Syntax error detection in proper compiler format.</p>
      </header>

      <div className="card">
        <h2 className="flex items-center gap-2">
          Source Code
          {isAnalyzed && (
            <span className={errors.length > 0 ? "status-badge status-error" : "status-badge status-success"}>
              {errors.length > 0 ? `${errors.length} Errors Found` : "No Errors"}
            </span>
          )}
        </h2>
        <textarea 
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste your C code here..."
          spellCheck="false"
        />
        <button onClick={analyzeCode} className="btn" style={{ marginTop: '1rem' }}>
          <Play size={18} fill="currentColor" style={{ marginRight: '8px' }} />
          Analyze Code
        </button>
      </div>

      <div className="results-grid">
        {/* Errors Section */}
        <div className="card">
          <h2 className="flex items-center gap-2">
            <AlertCircle size={20} className={errors.length > 0 ? "text-red-500" : "text-green-500"} />
            Error List
          </h2>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {errors.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--success)' }}>
                <CheckCircle2 size={40} style={{ margin: '0 auto 1rem' }} />
                <p>Code is syntactically correct!</p>
              </div>
            ) : (
              errors.map((error, idx) => (
                <div key={idx} className="list-item" style={{ flexDirection: 'column', gap: '4px' }}>
                  <div className="flex justify-between w-full">
                    <span className="error-msg">Line {error.line}: {error.message}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Suggest: {error.suggestion}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Tokens Section */}
        <div className="card">
          <h2 className="flex items-center gap-2">
            <List size={20} className="text-blue-500" />
            Tokens
          </h2>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {tokens.map((token, idx) => (
              <div key={idx} className="list-item">
                <span className="token-type">{token.type}</span>
                <code style={{ color: 'var(--text)' }}>"{token.value}"</code>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Symbol Table Section */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="flex items-center gap-2">
          <Database size={20} className="text-purple-500" />
          Symbol Table
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Identifier</th>
                <th>Type</th>
                <th>Scope</th>
                <th>Line</th>
              </tr>
            </thead>
            <tbody>
              {symbolTable.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem' }}>No symbols found</td>
                </tr>
              ) : (
                symbolTable.map((symbol, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{symbol.name}</td>
                    <td style={{ color: 'var(--accent)' }}>{symbol.type}</td>
                    <td style={{ fontStyle: 'italic', color: 'var(--text-dim)' }}>{symbol.scope}</td>
                    <td>{symbol.line}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <footer style={{ marginTop: '3rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.875rem' }}>
        <p>© 2026 Compiler Design Project | Simple Analysis Report</p>
      </footer>
    </div>
  );
}
