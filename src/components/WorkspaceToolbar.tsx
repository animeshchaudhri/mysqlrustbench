import { VscNewFile, VscPlay, VscDatabase, VscColorMode } from 'react-icons/vsc';
import { ThemeName } from '../utils/themes';
import { Environment, environments } from '../services/api';
import { ExecuteMode, LIMIT_OPTIONS, THEME_OPTIONS } from '../utils/constants';

export type { ExecuteMode };

interface WorkspaceToolbarProps {
  environment: Environment;
  isConnected: boolean;
  mysqlVersion: string | null;
  selectedDatabase: string | null;
  databases: string[];
  onSelectDatabase: (db: string) => void;
  onExecute: (mode: ExecuteMode) => void;
  isExecuting: boolean;
  onNewTab: () => void;
  rowLimit: number;
  onRowLimitChange: (limit: number) => void;
  hasSelection: boolean;
  theme: ThemeName;
  onThemeChange: (theme: ThemeName) => void;
  onRetryConnection: () => void;
}

export default function WorkspaceToolbar({
  environment,
  isConnected,
  mysqlVersion,
  selectedDatabase,
  databases,
  onSelectDatabase,
  onExecute,
  isExecuting,
  onNewTab,
  rowLimit,
  onRowLimitChange,
  hasSelection,
  theme,
  onThemeChange,
}: WorkspaceToolbarProps) {
  const envConfig = environments[environment];

  return (
    <div className="h-12 bg-wb-panel border-b border-wb-border flex items-center px-4 gap-3">
      <div 
        className="flex items-center gap-2 px-2 py-1 rounded text-xs font-semibold"
        style={{ backgroundColor: `${envConfig.color}20`, color: envConfig.color, border: `1px solid ${envConfig.color}40` }}
      >
        <span>{envConfig.label.toUpperCase()}</span>
      </div>

      <div className="h-6 w-px bg-wb-border" />

      <div className="flex items-center gap-2">
        <button
          onClick={onNewTab}
          className="flex items-center gap-2 px-3 py-1.5 bg-wb-sidebar hover:bg-wb-border rounded text-sm transition-colors"
        >
          <VscNewFile size={16} />
          <span>New Query</span>
        </button>
      </div>

      <div className="h-6 w-px bg-wb-border" />

      {isConnected ? (
        <>
          <div className="flex items-center gap-2 text-sm">
            <VscDatabase size={14} className="text-wb-success" />
            <span className="text-wb-success">Connected</span>
            {mysqlVersion && (
              <span className="text-wb-muted">(MySQL {mysqlVersion})</span>
            )}
          </div>

          <select
            value={selectedDatabase || ''}
            onChange={(e) => onSelectDatabase(e.target.value)}
            className="bg-wb-sidebar border border-wb-border rounded px-2 py-1 text-sm text-wb-text"
          >
            <option value="">Select Database</option>
            {databases.map((db) => (
              <option key={db} value={db}>
                {db}
              </option>
            ))}
          </select>

          <div className="h-6 w-px bg-wb-border" />

          <div className="flex items-center gap-2">
            <label className="text-xs text-wb-muted">Limit:</label>
            <select
              value={rowLimit}
              onChange={(e) => onRowLimitChange(Number(e.target.value))}
              className="bg-wb-sidebar border border-wb-border rounded px-2 py-1 text-sm text-wb-text"
            >
              {LIMIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="h-6 w-px bg-wb-border" />

          <div className="flex items-center gap-1">
            <button
              onClick={() => onExecute(hasSelection ? 'selected' : 'all')}
              disabled={isExecuting}
              title={hasSelection ? 'Execute Selected Text (⌘↵)' : 'Execute All Queries (⌘↵)'}
              className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors text-white ${
                isExecuting
                  ? 'bg-gray-600 cursor-not-allowed'
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              <VscPlay size={16} />
              <span>{isExecuting ? 'Running...' : hasSelection ? 'Run Selected' : 'Run'}</span>
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2 text-sm text-wb-warning">
          <VscDatabase size={14} />
          <span>Connecting to {envConfig.label}...</span>
        </div>
      )}

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <VscColorMode size={14} className="text-wb-muted" />
          <select
            value={theme}
            onChange={(e) => onThemeChange(e.target.value as ThemeName)}
            className="bg-wb-sidebar border border-wb-border rounded px-2 py-1 text-sm text-wb-text"
          >
            {THEME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs text-wb-muted">
          Read-Only
        </div>
      </div>
    </div>
  );
}
