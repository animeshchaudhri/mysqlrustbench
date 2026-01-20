interface TrieNode {
  children: Map<string, TrieNode>;
  isEndOfWord: boolean;
  data?: TableInfo;
}

export interface TableInfo {
  name: string;
  type: 'TABLE' | 'VIEW';
  database?: string;
}

export class Trie {
  private root: TrieNode;

  constructor() {
    this.root = this.createNode();
  }

  private createNode(): TrieNode {
    return {
      children: new Map(),
      isEndOfWord: false,
    };
  }

  insert(table: TableInfo): void {
    let current = this.root;
    const key = table.name.toLowerCase();

    for (const char of key) {
      if (!current.children.has(char)) {
        current.children.set(char, this.createNode());
      }
      current = current.children.get(char)!;
    }

    current.isEndOfWord = true;
    current.data = table;
  }

  search(prefix: string, limit: number = 10): TableInfo[] {
    const results: TableInfo[] = [];
    let current = this.root;
    const lowerPrefix = prefix.toLowerCase();

    for (const char of lowerPrefix) {
      if (!current.children.has(char)) {
        return results;
      }
      current = current.children.get(char)!;
    }

    this.collectWords(current, results, limit);
    return results;
  }

  private collectWords(node: TrieNode, results: TableInfo[], limit: number): void {
    if (results.length >= limit) return;

    if (node.isEndOfWord && node.data) {
      results.push(node.data);
    }

    for (const [, child] of node.children) {
      if (results.length >= limit) break;
      this.collectWords(child, results, limit);
    }
  }

  clear(): void {
    this.root = this.createNode();
  }

  static fromTables(tables: { name: string; type: string }[], database?: string): Trie {
    const trie = new Trie();
    for (const table of tables) {
      trie.insert({
        name: table.name,
        type: table.type as 'TABLE' | 'VIEW',
        database,
      });
    }
    return trie;
  }
}
