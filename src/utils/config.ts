import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { SeedConfig, DbType, OutputMode } from '../types';

const CONFIG_FILE = 'seed-master.config.json';

export function loadConfig(): SeedConfig {
  const defaults: SeedConfig = {
    batchSize: 100,
    defaultOutput: 'insert',
  };

  const configPath = path.resolve(process.cwd(), CONFIG_FILE);
  let fileConfig: Partial<SeedConfig> = {};

  if (fs.existsSync(configPath)) {
    try {
      const raw = fs.readFileSync(configPath, 'utf-8');
      fileConfig = JSON.parse(raw) as Partial<SeedConfig>;
    } catch {
      
    }
  }

  const connection = fileConfig.connection;

  return {
    ...defaults,
    ...fileConfig,
    ...(connection ? { connection } : {}),
  };
}

export function parseDbType(value: string): DbType {
  const valid: DbType[] = ['postgres', 'mysql', 'mongo'];
  if (!valid.includes(value as DbType)) {
    throw new Error(`Invalid --db value: "${value}". Choose from: ${valid.join(', ')}`);
  }
  return value as DbType;
}

/**
 * Validates that the --output flag value is one of the supported modes.
 */
export function parseOutputMode(value: string): OutputMode {
  const valid: OutputMode[] = ['insert', 'json', 'sql', 'csv'];
  if (!valid.includes(value as OutputMode)) {
    throw new Error(`Invalid --output value: "${value}". Choose from: ${valid.join(', ')}`);
  }
  return value as OutputMode;
}
