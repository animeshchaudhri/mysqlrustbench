import { useState } from 'react';
import { VscDatabase, VscTable, VscChevronRight, VscChevronDown, VscRefresh } from 'react-icons/vsc';

interface SidebarProps {
  isConnected: boolean;
  selectedDatabase: string | null;
  tables: { name: string; type: string }[];
  onTableClick: (table: string) => void;
  onRefreshTables: () => void;
}

export default function Sidebar({
  isConnected,
  selectedDatabase,
  tables,
  onTableClick,
  onRefreshTables,
}: SidebarProps) {
  const [showTables, setShowTables] = useState(true);
  const [tableFilter, setTableFilter] = useState('');

  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(tableFilter.toLowerCase())
  );

  return (
    <div className="h-full bg-wb-sidebar flex flex-col">
      <div className="p-3 border-b border-wb-border">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-wb-muted">
          Database Explorer
        </h2>
      </div>

      <div className="flex-1 overflow-auto p-2">
        {!isConnected ? (
          <div className="text-center text-wb-muted text-sm py-8">
            <VscDatabase size={32} className="mx-auto mb-2 opacity-50" />
            <p>Connecting...</p>
            <p className="text-xs mt-1">Please wait</p>
          </div>
        ) : !selectedDatabase ? (
          <div className="text-center text-wb-muted text-sm py-8">
            <VscDatabase size={32} className="mx-auto mb-2 opacity-50" />
            <p>No database selected</p>
            <p className="text-xs mt-1">Select a database from toolbar</p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2 p-2 rounded bg-wb-panel">
              <VscDatabase size={16} className="text-wb-warning" />
              <span className="text-sm font-medium flex-1">{selectedDatabase}</span>
              <button
                onClick={onRefreshTables}
                className="p-1 hover:bg-wb-border rounded"
                title="Refresh tables"
              >
                <VscRefresh size={14} />
              </button>
            </div>

            <input
              type="text"
              placeholder="Filter tables..."
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              className="w-full bg-wb-bg border border-wb-border rounded px-2 py-1 text-xs text-wb-text focus:border-wb-accent focus:outline-none"
            />

            <div>
              <button
                onClick={() => setShowTables(!showTables)}
                className="w-full flex items-center gap-2 p-1.5 rounded text-sm hover:bg-wb-panel transition-colors text-wb-muted"
              >
                {showTables ? <VscChevronDown size={14} /> : <VscChevronRight size={14} />}
                <span>Tables ({filteredTables.length})</span>
              </button>

              {showTables && (
                <div className="ml-4 space-y-0.5 mt-1">
                  {filteredTables.length === 0 ? (
                    <div className="text-xs text-wb-muted py-2 pl-2">
                      {tableFilter ? 'No matching tables' : 'No tables found'}
                    </div>
                  ) : (
                    filteredTables.map((table) => (
                      <button
                        key={table.name}
                        onClick={() => onTableClick(table.name)}
                        className="w-full flex items-center gap-2 p-1.5 rounded text-sm hover:bg-wb-panel transition-colors text-left text-wb-text"
                      >
                        <VscTable size={14} className={table.type === 'VIEW' ? 'text-purple-400' : 'text-wb-accent'} />
                        <span className="truncate flex-1">{table.name}</span>
                        {table.type === 'VIEW' && (
                          <span className="text-xs text-purple-400">VIEW</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
