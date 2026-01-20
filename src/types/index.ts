export interface ColumnInfo {
  name: string;
  type: string;
  length: number;
}

export interface QueryResult {
  success: boolean;
  executionTime: number;
  rowCount: number;
  rows?: Record<string, unknown>[];
  columns?: ColumnInfo[];
  error?: string;
  sqlState?: string;
  query?: string;
}

export interface MultiQueryResult {
  results: QueryResult[];
  totalExecutionTime: number;
  successCount: number;
  errorCount: number;
}

export interface DatabaseInfo {
  name: string;
}

export interface TableInfo {
  name: string;
  type: string;
  rowCount?: number;
}

export interface TableColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  key: string;
  defaultValue: unknown;
  extra: string;
}

export interface ConnectionTestResult {
  success: boolean;
  version?: string;
  error?: string;
}

export interface QueryTab {
  id: string;
  name: string;
  query: string;
  result?: QueryResult;
  multiResults?: QueryResult[];
  isExecuting: boolean;
}
