import {
  QueryResult,
  DatabaseInfo,
  TableInfo,
  TableColumnInfo,
  ConnectionTestResult,
} from '../types';
import { invoke } from '@tauri-apps/api/core';

export type Environment =  'uat' | 'prod';

export interface EnvironmentConfig {
  name: Environment;
  label: string;
  url: string;
  color: string;
}

export const environments: Record<Environment, EnvironmentConfig> = {
  uat: {
    name: 'uat',
    label: 'UAT',
    url: 'url',
    color: '#cca700',
  },
  prod: {
    name: 'prod',
    label: 'Production',
    url: 'url',
    color: '#f14c4c',
  },
};

const STORAGE_KEY = 'mysqlrustbench_environment';

const getStoredEnvironment = (): Environment => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && stored in environments) {
    return stored as Environment;
  }
  return 'uat';
};

interface ProxyRequest {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string;
}

interface ProxyResponse {
  status: number;
  body: string;
  ok: boolean;
}

class ApiService {
  private currentEnv: Environment;

  constructor() {
    this.currentEnv = getStoredEnvironment();
  }

  get environment(): Environment {
    return this.currentEnv;
  }

  get baseUrl(): string {
    return environments[this.currentEnv].url;
  }

  get environmentConfig(): EnvironmentConfig {
    return environments[this.currentEnv];
  }

  setEnvironment(env: Environment): void {
    this.currentEnv = env;
    localStorage.setItem(STORAGE_KEY, env);
  }

  private async request<T>(
    endpoint: string,
    options: { method?: string; body?: string } = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const proxyRequest: ProxyRequest = {
        url,
        method: options.method || 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: options.body,
      };

      const response = await invoke<ProxyResponse>('proxy_request', { request: proxyRequest });

      if (!response.ok) {
        const error = JSON.parse(response.body || '{}');
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      const json = JSON.parse(response.body);
      
      if (json && typeof json === 'object' && 'data' in json) {
        return json.data as T;
      }
      
      return json as T;
    } catch (error: unknown) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(String(error));
    }
  }

  async getConnectionStatus(): Promise<ConnectionTestResult> {
    try {
      return await this.request<ConnectionTestResult>('/api/database/status');
    } catch (error: unknown) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async executeQuery(query: string, params?: unknown[]): Promise<QueryResult> {
    return this.request<QueryResult>('/api/database/execute', {
      method: 'POST',
      body: JSON.stringify({ query, params }),
    });
  }

  async getDatabases(): Promise<DatabaseInfo[]> {
    return this.request<DatabaseInfo[]>('/api/database/databases');
  }

  async getTables(database: string): Promise<TableInfo[]> {
    return this.request<TableInfo[]>(
      `/api/database/tables?database=${encodeURIComponent(database)}`
    );
  }

  async getTableColumns(database: string, table: string): Promise<TableColumnInfo[]> {
    return this.request<TableColumnInfo[]>(
      `/api/database/columns?database=${encodeURIComponent(database)}&table=${encodeURIComponent(table)}`
    );
  }

  async getCreateTableStatement(database: string, table: string): Promise<{ statement: string }> {
    return this.request<{ statement: string }>(
      `/api/database/create-statement?database=${encodeURIComponent(database)}&table=${encodeURIComponent(table)}`
    );
  }
}

export const api = new ApiService();
