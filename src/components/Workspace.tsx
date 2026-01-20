import { useState, useEffect } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import Sidebar from './Sidebar';
import QueryEditor, { ExecuteMode, getCurrentStatement } from './QueryEditor';
import ResultsPanel from './ResultsPanel';
import WorkspaceToolbar from './WorkspaceToolbar';
import { QueryTab, QueryResult } from '../types';
import { api, Environment } from '../services/api';
import { ThemeName } from '../utils/themes';

interface WorkspaceProps {
  environment: Environment;
  theme: ThemeName;
  onThemeChange: (theme: ThemeName) => void;
}

interface WorkspaceState {
  queryTabs: QueryTab[];
  activeTabId: string;
  selectedDatabase: string | null;
  rowLimit: number;
}

const getStorageKey = (env: Environment, key: string) => `mysqlrustbench_${env}_${key}`;

const getStoredState = (env: Environment): WorkspaceState => {
  try {
    const tabs = localStorage.getItem(getStorageKey(env, 'tabs'));
    const activeTab = localStorage.getItem(getStorageKey(env, 'activeTab'));
    const db = localStorage.getItem(getStorageKey(env, 'database'));
    const limit = localStorage.getItem(getStorageKey(env, 'limit'));

    return {
      queryTabs: tabs 
        ? JSON.parse(tabs).map((t: QueryTab) => ({ ...t, isExecuting: false, result: undefined, multiResults: undefined }))
        : [{ id: '1', name: 'Query 1', query: '', isExecuting: false }],
      activeTabId: activeTab || '1',
      selectedDatabase: db,
      rowLimit: limit ? parseInt(limit, 10) : 100,
    };
  } catch {
    return {
      queryTabs: [{ id: '1', name: 'Query 1', query: '', isExecuting: false }],
      activeTabId: '1',
      selectedDatabase: null,
      rowLimit: 100,
    };
  }
};

export default function Workspace({ environment, theme, onThemeChange }: WorkspaceProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [mysqlVersion, setMysqlVersion] = useState<string | null>(null);
  const [databases, setDatabases] = useState<string[]>([]);
  const [tables, setTables] = useState<{ name: string; type: string }[]>([]);
  const [editorSelection, setEditorSelection] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);

  const storedState = getStoredState(environment);
  const [queryTabs, setQueryTabs] = useState<QueryTab[]>(storedState.queryTabs);
  const [activeTabId, setActiveTabId] = useState(storedState.activeTabId);
  const [selectedDatabase, setSelectedDatabase] = useState<string | null>(storedState.selectedDatabase);
  const [rowLimit, setRowLimit] = useState(storedState.rowLimit);

  const activeTab = queryTabs.find((t) => t.id === activeTabId);
  const hasSelection = editorSelection.trim().length > 0;

  useEffect(() => {
    const tabsToSave = queryTabs.map(t => ({ id: t.id, name: t.name, query: t.query, isExecuting: false }));
    localStorage.setItem(getStorageKey(environment, 'tabs'), JSON.stringify(tabsToSave));
  }, [queryTabs, environment]);

  useEffect(() => {
    localStorage.setItem(getStorageKey(environment, 'activeTab'), activeTabId);
  }, [activeTabId, environment]);

  useEffect(() => {
    if (selectedDatabase) {
      localStorage.setItem(getStorageKey(environment, 'database'), selectedDatabase);
    }
  }, [selectedDatabase, environment]);

  useEffect(() => {
    localStorage.setItem(getStorageKey(environment, 'limit'), String(rowLimit));
  }, [rowLimit, environment]);

  useEffect(() => {
    api.setEnvironment(environment);
    checkConnection();
  }, [environment]);

  useEffect(() => {
    if (isConnected && selectedDatabase && databases.includes(selectedDatabase)) {
      handleSelectDatabase(selectedDatabase);
    }
  }, [isConnected, databases]);

  const checkConnection = async () => {
    setConnectionError(null);
    setIsConnected(false);
    setDatabases([]);
    setTables([]);
    
    try {
      api.setEnvironment(environment);
      const status = await api.getConnectionStatus();
      if (status.success) {
        setIsConnected(true);
        setMysqlVersion(status.version || null);
        const dbs = await api.getDatabases();
        setDatabases(dbs.map((d) => d.name));
      } else {
        setConnectionError(status.error || 'Connection failed');
      }
    } catch (error) {
      setConnectionError(String(error));
    }
  };

  const handleSelectDatabase = async (dbName: string) => {
    setSelectedDatabase(dbName);
    try {
      api.setEnvironment(environment);
      const tableList = await api.getTables(dbName);
      setTables(tableList);
    } catch (error) {
      console.error('Failed to load tables:', error);
    }
  };

  const applyLimitToQuery = (query: string, limit: number): string => {
    const trimmedQuery = query.trim().replace(/;+$/, '');
    const upperQuery = trimmedQuery.toUpperCase();
    if (!upperQuery.startsWith('SELECT')) return query;
    if (/\bLIMIT\s+\d+/i.test(trimmedQuery)) return query;
    if (limit === 0) return query;
    return `${trimmedQuery} LIMIT ${limit};`;
  };

  const splitQueries = (fullQuery: string): string[] => {
    return fullQuery.split(';').map((q) => q.trim()).filter((q) => q.length > 0);
  };

  const executeSingleQuery = async (query: string): Promise<QueryResult> => {
    try {
      api.setEnvironment(environment);
      const queryToExecute = applyLimitToQuery(query, rowLimit);
      return await api.executeQuery(queryToExecute);
    } catch (error) {
      return { success: false, executionTime: 0, rowCount: 0, error: String(error) };
    }
  };

  const handleExecuteQuery = async (mode: ExecuteMode = 'all') => {
    if (!activeTab) return;
    const fullQuery = activeTab.query.trim();
    if (!fullQuery) return;

    let queryToRun: string;
    switch (mode) {
      case 'selected':
        if (editorSelection.trim()) {
          queryToRun = editorSelection.trim();
        } else if (cursorPosition > 0) {
          queryToRun = getCurrentStatement(fullQuery, cursorPosition);
        } else {
          queryToRun = fullQuery;
        }
        break;
      case 'current':
        queryToRun = getCurrentStatement(fullQuery, cursorPosition);
        break;
      case 'all':
      default:
        queryToRun = fullQuery;
        break;
    }

    if (!queryToRun.trim()) return;

    setQueryTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId ? { ...t, isExecuting: true, result: undefined, multiResults: undefined } : t
      )
    );

    const queries = splitQueries(queryToRun);
    
    if (queries.length > 1) {
      const results: QueryResult[] = [];
      for (const q of queries) {
        const result = await executeSingleQuery(q);
        results.push({ ...result, query: q });
        if (!result.success) break;
      }
      setQueryTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId 
            ? { ...t, isExecuting: false, multiResults: results, result: results[0] } 
            : t
        )
      );
    } else {
      const result = await executeSingleQuery(queries[0] || queryToRun);
      setQueryTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId ? { ...t, isExecuting: false, result: { ...result, query: queries[0] || queryToRun }, multiResults: undefined } : t
        )
      );
    }
  };

  const handleSelectionChange = (selection: string, pos: number) => {
    setEditorSelection(selection);
    setCursorPosition(pos);
  };

  const handleQueryChange = (query: string) => {
    setQueryTabs((prev) => prev.map((t) => (t.id === activeTabId ? { ...t, query } : t)));
  };

  const handleNewTab = () => {
    const newId = String(Date.now());
    const newTab: QueryTab = { id: newId, name: `Query ${queryTabs.length + 1}`, query: '', isExecuting: false };
    setQueryTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
  };

  const handleCloseTab = (tabId: string) => {
    if (queryTabs.length === 1) return;
    const newTabs = queryTabs.filter((t) => t.id !== tabId);
    setQueryTabs(newTabs);
    if (activeTabId === tabId) setActiveTabId(newTabs[0].id);
  };

  const handleTableClick = (tableName: string) => {
    if (!selectedDatabase) return;
    const limitClause = rowLimit > 0 ? ` LIMIT ${rowLimit}` : '';
    const query = `SELECT * FROM \`${selectedDatabase}\`.\`${tableName}\`${limitClause};`;
    handleQueryChange(query);
  };

  return (
    <div className="h-full flex flex-col">
      <WorkspaceToolbar
        environment={environment}
        isConnected={isConnected}
        mysqlVersion={mysqlVersion}
        selectedDatabase={selectedDatabase}
        databases={databases}
        onSelectDatabase={handleSelectDatabase}
        onExecute={handleExecuteQuery}
        isExecuting={activeTab?.isExecuting || false}
        onNewTab={handleNewTab}
        rowLimit={rowLimit}
        onRowLimitChange={setRowLimit}
        hasSelection={hasSelection}
        theme={theme}
        onThemeChange={onThemeChange}
        onRetryConnection={checkConnection}
      />

      {connectionError && (
        <div className="px-4 py-2 bg-red-900/50 border-b border-red-800 text-red-300 text-sm flex items-center justify-between">
          <span>Connection Error: {connectionError}</span>
          <button onClick={checkConnection} className="px-3 py-1 bg-red-800 hover:bg-red-700 rounded text-xs">
            Retry
          </button>
        </div>
      )}

      <PanelGroup direction="horizontal" className="flex-1">
        <Panel defaultSize={20} minSize={15} maxSize={35}>
          <Sidebar
            isConnected={isConnected}
            selectedDatabase={selectedDatabase}
            tables={tables}
            onTableClick={handleTableClick}
            onRefreshTables={() => selectedDatabase && handleSelectDatabase(selectedDatabase)}
          />
        </Panel>

        <PanelResizeHandle className="w-1 bg-wb-border hover:bg-wb-accent transition-colors" />

        <Panel defaultSize={80}>
          <PanelGroup direction="vertical">
            <Panel defaultSize={50} minSize={20}>
              <QueryEditor
                tabs={queryTabs}
                activeTabId={activeTabId}
                onTabChange={setActiveTabId}
                onTabClose={handleCloseTab}
                onQueryChange={handleQueryChange}
                onExecute={handleExecuteQuery}
                tables={tables}
                selectedDatabase={selectedDatabase}
                onSelectionChange={handleSelectionChange}
              />
            </Panel>

            <PanelResizeHandle className="h-1 bg-wb-border hover:bg-wb-accent transition-colors" />

            <Panel defaultSize={50} minSize={20}>
              <ResultsPanel 
                result={activeTab?.result} 
                multiResults={activeTab?.multiResults}
                isExecuting={activeTab?.isExecuting || false} 
              />
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>
    </div>
  );
}
