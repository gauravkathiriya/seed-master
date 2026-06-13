import { Pool, PoolClient } from 'pg';
import { DbAdapter } from '../types';

export class PostgresAdapter implements DbAdapter {
  private pool: Pool;
  private client: PoolClient | null = null;

  constructor(private readonly connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async connect(): Promise<void> {
    try {
      this.client = await this.pool.connect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PostgreSQL connection failed: ${msg}`);
    }
  }

  async tableExists(model: string): Promise<boolean> {
    if (!this.client) throw new Error('PostgreSQL: not connected');
    const tableName = model.toLowerCase();
    const result = await this.client.query(
      `SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = $1`,
      [tableName]
    );
    return result.rowCount !== null && result.rowCount > 0;
  }

  async createTable(model: string, sampleRecord: Record<string, unknown>): Promise<void> {
    if (!this.client) throw new Error('PostgreSQL: not connected');
    const tableName = model.toLowerCase();
    const columns = Object.entries(sampleRecord).map(([col, val]) => {
      const pgType = inferPgType(val);
      return `"${col}" ${pgType}`;
    });
    const sql = `CREATE TABLE IF NOT EXISTS "${tableName}" (${columns.join(', ')})`;
    await this.client.query(sql);
  }

  async insertBatch(model: string, records: Record<string, unknown>[]): Promise<void> {
    if (!this.client) throw new Error('PostgreSQL: not connected');
    if (records.length === 0) return;

    const columns = Object.keys(records[0]);
    const tableName = model.toLowerCase();

    const params: unknown[] = [];
    const rowPlaceholders: string[] = [];

    records.forEach((record) => {
      const valuePlaceholders: string[] = [];
      columns.forEach((col) => {
        params.push(record[col]);
        valuePlaceholders.push(`$${params.length}`);
      });
      rowPlaceholders.push(`(${valuePlaceholders.join(', ')})`);
    });

    const sql = [
      `INSERT INTO "${tableName}"`,
      `(${columns.map((c) => `"${c}"`).join(', ')})`,
      `VALUES ${rowPlaceholders.join(', ')}`,
    ].join(' ');

    try {
      await this.client.query(sql, params);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PostgreSQL insert failed on table "${tableName}": ${msg}`);
    }
  }

  async fetchIds(model: string): Promise<unknown[]> {
    if (!this.client) throw new Error('PostgreSQL: not connected');
    const tableName = model.toLowerCase();

    try {
      const result = await this.client.query(`SELECT id FROM "${tableName}" LIMIT 10000`);
      return result.rows.map((row: { id: unknown }) => row.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PostgreSQL fetchIds failed on table "${tableName}": ${msg}`);
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.release();
      this.client = null;
    }
    await this.pool.end();
  }
}

function inferPgType(val: unknown): string {
  if (typeof val === 'number') {
    return Number.isInteger(val) ? 'INTEGER' : 'NUMERIC';
  }
  if (typeof val === 'boolean') return 'BOOLEAN';
  if (val instanceof Date) return 'TIMESTAMPTZ';
  // ISO date strings
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) return 'TIMESTAMPTZ';
  return 'TEXT';
}
