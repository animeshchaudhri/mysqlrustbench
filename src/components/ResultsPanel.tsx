import { useState, useMemo } from 'react';
import { VscCheck, VscError, VscLoading, VscSearch, VscTriangleUp, VscTriangleDown, VscJson } from 'react-icons/vsc';
import { QueryResult } from '../types';
import JsonViewer from './JsonViewer';

interface ResultsPanelProps {
  result?: QueryResult;
  multiResults?: QueryResult[];
  isExecuting: boolean;
}

type SortDirection = 'asc' | 'desc' | null;

interface SortState {
  column: string | null;
  direction: SortDirection;
}

interface JsonViewerState {
  isOpen: boolean;
  json: unknown;
  columnName: string;
}

export default function ResultsPanel({ result, multiResults, isExecuting }: ResultsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortState, setSortState] = useState<SortState>({ column: null, direction: null });
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [jsonViewer, setJsonViewer] = useState<JsonViewerState>({ isOpen: false, json: null, columnName: '' });

  const allResults = multiResults || (result ? [result] : []);
  const activeResult = allResults[activeResultIndex] || result;

  useMemo(() => {
    if (activeResultIndex >= allResults.length) {
      setActiveResultIndex(0);
    }
  }, [allResults.length, activeResultIndex]);

  const handleSort = (columnName: string) => {
    setSortState((prev) => {
      if (prev.column !== columnName) {
        return { column: columnName, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { column: columnName, direction: 'desc' };
      }
      if (prev.direction === 'desc') {
        return { column: null, direction: null };
      }
      return { column: columnName, direction: 'asc' };
    });
  };

  const filteredAndSortedRows = useMemo(() => {
    if (!activeResult?.rows) return [];

    let rows = [...activeResult.rows];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      rows = rows.filter((row) =>
        Object.values(row).some((val) =>
          String(val).toLowerCase().includes(query)
        )
      );
    }

    if (sortState.column && sortState.direction) {
      rows.sort((a, b) => {
        const aVal = a[sortState.column!];
        const bVal = b[sortState.column!];

        if (aVal === null || aVal === undefined) return 1;
        if (bVal === null || bVal === undefined) return -1;

        let comparison = 0;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal;
        } else {
          comparison = String(aVal).localeCompare(String(bVal));
        }

        return sortState.direction === 'desc' ? -comparison : comparison;
      });
    }

    return rows;
  }, [activeResult?.rows, searchQuery, sortState]);

  if (isExecuting) {
    return (
      <div className="h-full flex items-center justify-center bg-wb-bg">
        <div className="flex flex-col items-center gap-3 text-wb-muted">
          <VscLoading size={32} className="animate-spin" />
          <span>Executing query...</span>
        </div>
      </div>
    );
  }

  if (!activeResult && allResults.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-wb-bg">
        <div className="text-wb-muted text-center">
          <p>No results yet</p>
          <p className="text-sm mt-1">Execute a query to see results</p>
        </div>
      </div>
    );
  }

  const getQueryPreview = (q?: string) => {
    if (!q) return 'Result';
    const cleaned = q.trim().substring(0, 30);
    return cleaned.length < q.trim().length ? `${cleaned}...` : cleaned;
  };

  return (
    <div className="h-full flex flex-col bg-wb-bg">
      {allResults.length > 1 && (
        <div className="flex items-center bg-wb-sidebar border-b border-wb-border overflow-x-auto">
          {allResults.map((res, idx) => (
            <button
              key={idx}
              onClick={() => {
                setActiveResultIndex(idx);
                setSearchQuery('');
                setSortState({ column: null, direction: null });
              }}
              className={`px-3 py-1.5 text-xs border-r border-wb-border flex items-center gap-2 whitespace-nowrap ${
                idx === activeResultIndex
                  ? 'bg-wb-bg text-wb-text'
                  : 'text-wb-muted hover:text-wb-text hover:bg-wb-panel'
              }`}
            >
              {res.success ? (
                <VscCheck size={12} className="text-wb-success" />
              ) : (
                <VscError size={12} className="text-wb-error" />
              )}
              <span>Result {idx + 1}</span>
              <span className="text-wb-muted">({res.rowCount} rows)</span>
            </button>
          ))}
        </div>
      )}

      {activeResult && (
        <div className="h-10 bg-wb-panel border-b border-wb-border flex items-center px-3 gap-4">
          {activeResult.success ? (
            <>
              <div className="flex items-center gap-1 text-wb-success">
                <VscCheck size={14} />
                <span className="text-sm">Success</span>
              </div>
              <span className="text-xs text-wb-muted">
                {filteredAndSortedRows.length}
                {searchQuery && ` / ${activeResult.rowCount}`} row{filteredAndSortedRows.length !== 1 ? 's' : ''}
              </span>
              <span className="text-xs text-wb-muted">
                {activeResult.executionTime}ms
              </span>
              {activeResult.query && (
                <span className="text-xs text-wb-muted truncate max-w-xs" title={activeResult.query}>
                  {getQueryPreview(activeResult.query)}
                </span>
              )}

              {activeResult.rows && activeResult.rows.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <div className="relative">
                    <VscSearch size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-wb-muted" />
                    <input
                      type="text"
                      placeholder="Filter results..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-wb-bg border border-wb-border rounded pl-7 pr-2 py-1 text-xs w-48 text-wb-text focus:border-wb-accent focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 text-wb-error">
              <VscError size={14} />
              <span className="text-sm">Error: {activeResult.error}</span>
            </div>
          )}
        </div>
      )}

      {activeResult?.success && activeResult.rows && activeResult.rows.length > 0 ? (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0">
              <tr className="bg-wb-panel">
                <th className="border-b border-r border-wb-border px-3 py-2 text-left text-xs font-semibold text-wb-muted w-12">
                  #
                </th>
                {activeResult.columns?.map((col) => (
                  <th
                    key={col.name}
                    className="border-b border-r border-wb-border px-3 py-2 text-left cursor-pointer hover:bg-wb-sidebar/50 select-none"
                    onClick={() => handleSort(col.name)}
                  >
                    <div className="flex items-center gap-1">
                      <div>
                        <div className="font-semibold text-wb-text">{col.name}</div>
                        <div className="text-xs text-wb-muted font-normal">{col.type}</div>
                      </div>
                      <div className="ml-auto">
                        {sortState.column === col.name && sortState.direction === 'asc' && (
                          <VscTriangleUp size={12} className="text-wb-accent" />
                        )}
                        {sortState.column === col.name && sortState.direction === 'desc' && (
                          <VscTriangleDown size={12} className="text-wb-accent" />
                        )}
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedRows.map((row, idx) => (
                <tr
                  key={idx}
                  className={`${
                    idx % 2 === 0 ? 'bg-wb-bg' : 'bg-wb-sidebar/30'
                  } hover:bg-wb-sidebar/50`}
                >
                  <td className="border-b border-r border-wb-border px-3 py-1.5 text-wb-muted text-xs">
                    {idx + 1}
                  </td>
                  {activeResult?.columns?.map((col) => {
                    const cellValue = row[col.name];
                    const isJson = isJsonValue(cellValue);
                    
                    return (
                      <td
                        key={col.name}
                        className={`border-b border-r border-wb-border px-3 py-1.5 max-w-xs truncate text-wb-text ${
                          isJson ? 'cursor-pointer hover:bg-wb-accent/20' : ''
                        }`}
                        title={isJson ? 'Click to view JSON' : formatCellValue(cellValue)}
                        onClick={isJson ? () => setJsonViewer({ isOpen: true, json: cellValue, columnName: col.name }) : undefined}
                      >
                        {isJson ? (
                          <span className="flex items-center gap-1 text-wb-accent">
                            <VscJson size={12} />
                            <span className="truncate">{formatCellValue(cellValue)}</span>
                          </span>
                        ) : (
                          formatCellValue(cellValue)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeResult?.success ? (
        <div className="flex-1 flex items-center justify-center text-wb-muted">
          Query executed successfully. No rows returned.
        </div>
      ) : null}

      {jsonViewer.isOpen && (
        <JsonViewer
          json={jsonViewer.json}
          columnName={jsonViewer.columnName}
          onClose={() => setJsonViewer({ isOpen: false, json: null, columnName: '' })}
        />
      )}
    </div>
  );
}

function isJsonValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  
  if (typeof value === 'object') return true;
  
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) ||
        (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        JSON.parse(trimmed);
        return true;
      } catch {
        return false;
      }
    }
  }
  
  return false;
}

function formatCellValue(value: unknown): string {
  if (value === null) return 'NULL';
  if (value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
