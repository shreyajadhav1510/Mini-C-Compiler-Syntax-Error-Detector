export interface SymbolEntry {
  name: string;
  type: string;
  scope: string;
  line: number;
}

export class SymbolTable {
  private symbols: Map<string, SymbolEntry> = new Map();

  public add(name: string, type: string, scope: string, line: number) {
    this.symbols.set(name, { name, type, scope, line });
  }

  public get(name: string): SymbolEntry | undefined {
    return this.symbols.get(name);
  }

  public has(name: string): boolean {
    return this.symbols.has(name);
  }

  public getAll(): SymbolEntry[] {
    return Array.from(this.symbols.values());
  }

  public clear() {
    this.symbols.clear();
  }
}
