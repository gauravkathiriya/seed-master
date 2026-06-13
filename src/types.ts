export type DbType = 'postgres' | 'mysql' | 'mongo';

export type OutputMode = 'insert' | 'json' | 'sql' | 'csv';

export interface FieldSchema {
  [fieldName: string]: string;
}

export interface ModelSchema {
  model: string;
  fields: FieldSchema;
}

export interface SeedConfig {
  db?: DbType;
  connection?: string;
  batchSize: number;
  defaultOutput: OutputMode;
}

export interface SeedOptions {
  model: string;
  count: number;
  db?: DbType;
  connection?: string;
  output: OutputMode;
  batchSize: number;
  schema?: string;
  ref?: string;
  createTable?: boolean;
}

export interface DbAdapter {
  connect(): Promise<void>;
  tableExists(model: string): Promise<boolean>;
  createTable(model: string, sampleRecord: Record<string, unknown>): Promise<void>;
  insertBatch(model: string, records: Record<string, unknown>[]): Promise<void>;
  fetchIds(model: string): Promise<unknown[]>;
  disconnect(): Promise<void>;
}

export type RecordGenerator = () => Record<string, unknown>;

export interface GeneratedBatch {
  records: Record<string, unknown>[];
  batchIndex: number;
  totalBatches: number;
}
