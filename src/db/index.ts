import { DbAdapter, DbType, SeedOptions } from '../types';
import { PostgresAdapter } from './postgres';
import { MySqlAdapter } from './mysql';
import { MongoAdapter } from './mongo';

export function detectDbType(connectionUrl: string): DbType {
  const url = connectionUrl.toLowerCase().trim();

  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    return 'postgres';
  }
  if (url.startsWith('mysql://')) {
    return 'mysql';
  }
  if (url.startsWith('mongodb://') || url.startsWith('mongodb+srv://')) {
    return 'mongo';
  }

  throw new Error(
    `Cannot detect database type from connection URL.\n` +
    `Expected prefix: postgres://, postgresql://, mysql://, mongodb://, or mongodb+srv://\n` +
    `Got: ${connectionUrl.slice(0, 30)}...`
  );
}

export function createAdapter(options: SeedOptions): DbAdapter {
  const connection = options.connection;

  if (!connection) {
    throw new Error(
      `No database connection string provided.\n` +
      `Set DATABASE_URL in your .env file, pass --connection <url>, or configure seed-master.config.json.`
    );
  }

  const dbType: DbType = options.db ?? detectDbType(connection);

  switch (dbType) {
    case 'postgres':
      return new PostgresAdapter(connection);
    case 'mysql':
      return new MySqlAdapter(connection);
    case 'mongo':
      return new MongoAdapter(connection);
    default:
      throw new Error(`Unsupported database type: ${dbType}`);
  }
}
