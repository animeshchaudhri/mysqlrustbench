import { useState, useEffect } from 'react';
import { VscClose, VscAdd } from 'react-icons/vsc';
import Workspace from './components/Workspace';
import { Environment, environments, EnvironmentConfig } from './services/api';
import { applyTheme, getStoredTheme, ThemeName } from './utils/themes';
import { APP_VERSION } from './utils/version';

interface EnvironmentTab {
  id: string;
  environment: Environment;
}

const STORAGE_KEYS = {
  ENV_TABS: 'mysqlrustbench_env_tabs',
  ACTIVE_ENV_TAB: 'mysqlrustbench_active_env_tab',
};

const getStoredEnvTabs = (): EnvironmentTab[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ENV_TABS);
    if (stored) {
      return JSON.parse(stored) as EnvironmentTab[];
    }
  } catch (e) {
    console.error('Failed to load env tabs:', e);
  }
  return [{ id: 'prod-1', environment: 'prod' }];
};

const getStoredActiveEnvTab = (): string => {
  return localStorage.getItem(STORAGE_KEYS.ACTIVE_ENV_TAB) || 'prod-1';
};

function App() {
  const [theme, setTheme] = useState<ThemeName>(getStoredTheme());
  const [envTabs, setEnvTabs] = useState<EnvironmentTab[]>(getStoredEnvTabs);
  const [activeEnvTabId, setActiveEnvTabId] = useState(getStoredActiveEnvTab);

  const activeEnvTab = envTabs.find((t) => t.id === activeEnvTabId) || envTabs[0];

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ENV_TABS, JSON.stringify(envTabs));
  }, [envTabs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ENV_TAB, activeEnvTabId);
  }, [activeEnvTabId]);

  const handleAddEnvTab = (env: Environment) => {
    const newId = `${env}-${Date.now()}`;
    const newTab: EnvironmentTab = { id: newId, environment: env };
    setEnvTabs((prev) => [...prev, newTab]);
    setActiveEnvTabId(newId);
  };

  const handleCloseEnvTab = (tabId: string) => {
    if (envTabs.length === 1) return;
    const newTabs = envTabs.filter((t) => t.id !== tabId);
    setEnvTabs(newTabs);
    if (activeEnvTabId === tabId) {
      setActiveEnvTabId(newTabs[0].id);
    }
  };

  const getTabLabel = (tab: EnvironmentTab): string => {
    const config = environments[tab.environment];
    const sameEnvTabs = envTabs.filter((t) => t.environment === tab.environment);
    if (sameEnvTabs.length > 1) {
      const index = sameEnvTabs.findIndex((t) => t.id === tab.id) + 1;
      return `${config.label} ${index}`;
    }
    return config.label;
  };

  return (
    <div className="h-screen flex flex-col bg-wb-bg text-wb-text">
      <div className="h-10 bg-wb-sidebar border-b border-wb-border flex items-center">
        <div className="flex items-center flex-1 overflow-x-auto">
          {envTabs.map((tab) => {
            const config = environments[tab.environment];
            const isActive = tab.id === activeEnvTabId;
            
            return (
              <div
                key={tab.id}
                className={`flex items-center gap-2 px-4 py-2 cursor-pointer border-r border-wb-border text-sm group ${
                  isActive
                    ? 'bg-wb-bg text-wb-text'
                    : 'text-wb-muted hover:text-wb-text hover:bg-wb-panel'
                }`}
                onClick={() => setActiveEnvTabId(tab.id)}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
                <span>{getTabLabel(tab)}</span>
                {envTabs.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseEnvTab(tab.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:bg-wb-border rounded p-0.5 transition-opacity"
                  >
                    <VscClose size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        
        <div className="flex items-center gap-1 px-2 border-l border-wb-border">
          {(Object.values(environments) as EnvironmentConfig[]).map((env) => (
            <button
              key={env.name}
              onClick={() => handleAddEnvTab(env.name)}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-wb-panel transition-colors"
              title={`Open new ${env.label} tab`}
            >
              <VscAdd size={12} />
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: env.color }}
              />
            </button>
          ))}
        </div>

        <div className="px-3 text-xs text-wb-muted border-l border-wb-border flex items-center gap-2">
          <span>MySQLRustBench Animesh's version</span>
          <span className="px-1.5 py-0.5 bg-wb-panel rounded text-[10px]">v{APP_VERSION}</span>
        </div>
      </div>

      {activeEnvTab && (
        <Workspace
          key={activeEnvTab.id}
          environment={activeEnvTab.environment}
          theme={theme}
          onThemeChange={setTheme}
        />
      )}
    </div>
  );
}

export default App;
