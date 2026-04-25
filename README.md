# C Syntax Error Analyzer

A sophisticated web-based tool designed to perform lexical and syntax analysis on C programs. This project demonstrates core Compiler Design principles, including tokenization, symbol table management, and error detection.

## 🛠 Technical Stack

| Category | Technology |
| :--- | :--- |
| **Frontend** | **React 19** (Functional Components & Hooks) |
| **Language** | **TypeScript** (Strictly typed compiler logic) |
| **Build Tool** | **Vite** (Optimized development workflow) |
| **Styling** | **Tailwind CSS v4** & **Vanilla CSS** (Glassmorphism design) |
| **Icons** | **Lucide React** |

---

## ✨ Key Features

- **Lexical Analysis (Lexer)**: Tokenizes source code into Keywords, Identifiers, Operators, and Literals.
- **Syntax Analysis (Parser)**: Identifies missing semicolons, unbalanced brackets, and incorrect declarations.
- **Suggestion Engine**: Provides real-time fixes for detected syntax errors.
- **Symbol Table**: Dynamically tracks identifiers, types, and scopes.
- **Interactive UI**: Clean, modern interface with real-time error reporting and token inspection.

---

## 🚀 Future Enhancements

1. **Semantic Analysis**: Add type-checking and declaration validation.
2. **Intermediate Code Generation**: Generate Three-Address Code (TAC).
3. **Code Optimization**: Implement constant folding and dead code elimination.
4. **Monaco Editor Integration**: Professional syntax highlighting and code editing.
5. **CFG Visualization**: Graph the control flow of the program.

---

## 📂 Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Development Server**:
   ```bash
   npm run dev
   ```

3. **Build for Production**:
   ```bash
   npm run build
   ```

---

## 📁 Project Structure

- `src/compiler/`: Contains the core logic for the Lexer, Parser, and Symbol Table.
- `src/App.tsx`: The main user interface and application state.
- `src/index.css`: Defines the global design system and aesthetic.
