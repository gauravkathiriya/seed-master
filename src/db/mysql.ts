import mysql from 'mysql2/promise';
import { DbAdapter } from '../types';

export class MySqlAdapter implements DbAdapter {
  private connection: mysql.Connection | null = null;

  constructor(private readonly connectionString: string) { }

  async connect(): Promise<void> {
    try {
      this.connection = await mysql.createConnection(this.connectionString);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MySQL connection failed: ${msg}`);
    }
  }

  async insertBatch(model: string, records: Record<string, unknown>[]): Promise<void> {
    if (!this.connection) throw new Error('MySQL: not connected');
    if (records.length === 0) return;

    const columns = Object.keys(records[0]);
    const tableName = model.toLowerCase();

    const rowPlaceholders = records.map(() => `(${columns.map(() => '?').join(', ')})`).join(', ');

    const values: unknown[] = [];
    records.forEach((record) => {
      columns.forEach((col) => {
        const val = record[col];
        values.push(typeof val === 'object' && val !== null ? JSON.stringify(val) : val);
      });
    });

    const sql = [
      `INSERT INTO \`${tableName}\``,
      `(${columns.map((c) => `\`${c}\``).join(', ')})`,
      `VALUES ${rowPlaceholders}`,
    ].join(' ');

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await this.connection.execute(sql, values as any);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MySQL insert failed on table \`${tableName}\`: ${msg}`);
    }
  }

  async fetchIds(model: string): Promise<unknown[]> {
    if (!this.connection) throw new Error('MySQL: not connected');
    const tableName = model.toLowerCase();

    try {
      const [rows] = await this.connection.execute<mysql.RowDataPacket[]>(
        `SELECT id FROM \`${tableName}\` LIMIT 10000`
      );
      return rows.map((row) => row.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MySQL fetchIds failed on table \`${tableName}\`: ${msg}`);
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.end();
      this.connection = null;
    }
  }
}
