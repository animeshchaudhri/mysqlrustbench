import { useMemo, useCallback, useRef } from 'react';
import CodeMirror, { ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { sql, MySQL } from '@codemirror/lang-sql';
import { autocompletion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { VscClose } from 'react-icons/vsc';
import { QueryTab } from '../types';
import { Trie } from '../utils/trie';

export type ExecuteMode = 'all' | 'selected' | 'current';

interface QueryEditorProps {
  tabs: QueryTab[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onQueryChange: (query: string) => void;
  onExecute: (mode: ExecuteMode) => void;
  tables: { name: string; type: string }[];
  selectedDatabase: string | null;
  onSelectionChange?: (selection: string, cursorPos: number) => void;
}

export function getCurrentStatement(query: string, cursorPos: number): string {
  const statements: { text: string; start: number; end: number }[] = [];
  let currentPos = 0;
  
  const parts = query.split(';');
  
  for (let i = 0; i < parts.length; i++) {
    const text = parts[i];
    const start = currentPos;
    const end = currentPos + text.length;
    
    if (text.trim()) {
      statements.push({ text: text.trim(), start, end });
    }
    
    currentPos = end + 1;
  }
  
  for (const stmt of statements) {
    if (cursorPos >= stmt.start && cursorPos <= stmt.end + 1) {
      return stmt.text;
    }
  }
  
  if (statements.length > 0) {
    return statements[statements.length - 1].text;
  }
  
  return query.trim();
}

export default function QueryEditor({
  tabs,
  activeTabId,
  onTabChange,
  onTabClose,
  onQueryChange,
  onExecute,
  tables,
  selectedDatabase,
  onSelectionChange,
}: QueryEditorProps) {
  const activeTab = tabs.find((t) => t.id === activeTabId);
  const editorRef = useRef<ReactCodeMirrorRef>(null);

  const tableTrie = useMemo(() => {
    return Trie.fromTables(tables, selectedDatabase || undefined);
  }, [tables, selectedDatabase]);

  const tableCompletion = useCallback(
    (context: CompletionContext): CompletionResult | null => {
      const word = context.matchBefore(/[\w`]+/);
      if (!word || word.from === word.to) return null;

      const searchTerm = word.text.replace(/`/g, '');
      if (searchTerm.length < 1) return null;

      const matches = tableTrie.search(searchTerm, 15);

      if (matches.length === 0) return null;

      return {
        from: word.from,
        options: matches.map((table) => ({
          label: table.name,
          type: table.type === 'VIEW' ? 'class' : 'variable',
          detail: table.type,
          info: selectedDatabase ? `${selectedDatabase}.${table.name}` : table.name,
          apply: `\`${table.name}\``,
          boost: table.type === 'TABLE' ? 1 : 0,
        })),
      };
    },
    [tableTrie, selectedDatabase]
  );

  const extensions = useMemo(() => {
    return [
      sql({ dialect: MySQL }),
      autocompletion({
        override: [tableCompletion],
        activateOnTyping: true,
        maxRenderedOptions: 15,
      }),
    ];
  }, [tableCompletion]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      
      const view = editorRef.current?.view;
      if (view) {
        const selection = view.state.sliceDoc(
          view.state.selection.main.from,
          view.state.selection.main.to
        );
        if (selection.trim()) {
          onExecute('selected');
        } else {
          onExecute('current');
        }
      } else {
        onExecute('current');
      }
    }
    
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      onExecute('all');
    }
  };

  const handleUpdate = useCallback(() => {
    if (onSelectionChange && editorRef.current?.view) {
      const view = editorRef.current.view;
      const selection = view.state.sliceDoc(
        view.state.selection.main.from,
        view.state.selection.main.to
      );
      const cursorPos = view.state.selection.main.head;
      onSelectionChange(selection, cursorPos);
    }
  }, [onSelectionChange]);

  return (
    <div className="h-full flex flex-col bg-wb-bg">
      <div className="flex items-center bg-wb-panel border-b border-wb-border overflow-x-auto">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`flex items-center gap-2 px-4 py-2 cursor-pointer border-r border-wb-border text-sm ${
              tab.id === activeTabId
                ? 'bg-wb-bg text-wb-text'
                : 'text-wb-muted hover:text-wb-text hover:bg-wb-sidebar'
            }`}
            onClick={() => onTabChange(tab.id)}
          >
            <span>{tab.name}</span>
            {tab.isExecuting && (
              <span className="w-2 h-2 bg-wb-warning rounded-full animate-pulse" />
            )}
            {tabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }}
                className="hover:bg-wb-border rounded p-0.5"
              >
                <VscClose size={14} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-hidden" onKeyDown={handleKeyDown}>
        <CodeMirror
          ref={editorRef}
          value={activeTab?.query || ''}
          height="100%"
          extensions={extensions}
          onChange={(value: string) => onQueryChange(value)}
          onUpdate={handleUpdate}
          theme="dark"
          placeholder="-- Enter your SQL query here (Read-only: SELECT, SHOW, DESCRIBE, EXPLAIN)
-- Ctrl+Enter: Execute current statement or selected text
-- Ctrl+Shift+Enter: Execute all statements
-- Start typing table name for autocomplete suggestions

SELECT * FROM your_table LIMIT 100;"
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightActiveLine: true,
            foldGutter: true,
            autocompletion: false,
            bracketMatching: true,
          }}
        />
      </div>

      <div className="h-6 bg-wb-panel border-t border-wb-border flex items-center px-3 text-xs text-wb-muted">
        <span>SQL | MySQL</span>
        <div className="mx-2">|</div>
        <span>{tables.length} tables available</span>
        <div className="flex-1" />
        <span>⌘↵ Current | ⌘⇧↵ All</span>
      </div>
    </div>
  );
}

export { getCurrentStatement as getStatementAtCursor };
