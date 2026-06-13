import { Command, InvalidArgumentError } from 'commander';
import * as readline from 'readline';
import { loadConfig, parseDbType, parseOutputMode } from './utils/config';
import {
  printBanner,
  printSummary,
  logInfo,
  logWarn,
  logError,
  VERSION,
} from './utils/logger';
import { resolveGenerator, generateBatches } from './generator/index';
import { createAdapter, detectDbType } from './db/index';
import { SeedProgress } from './utils/progress';
import { JsonWriter } from './output/json';
import { SqlWriter } from './output/sql';
import { CsvWriter } from './output/csv';
import { DbType, OutputMode, SeedOptions } from './types';

const program = new Command();

program
  .name('seed-master')
  .description('Generate realistic fake seed data and insert into PostgreSQL, MySQL, or MongoDB.')
  .version(VERSION, '-v, --version');

// ─── dummy command ────────────────────────────────────────────────────────────
// Simply generates dummy JSON for a model and prints it to stdout.
// No database needed.
program
  .command('dummy <model> [count]')
  .description('Generate dummy JSON data for a model and print it to stdout. No database required.')
  .option('--schema <path>', 'Path to a custom JSON schema file')
  .action((model: string, countArg: string | undefined, opts: { schema?: string }) => {
    try {
      const count = parseInt(countArg ?? '10', 10);
      if (isNaN(count) || count < 1) {
        throw new Error(`Invalid count: "${countArg}". Must be a positive integer.`);
      }

      const generator = resolveGenerator(model, opts.schema);
      const records: Record<string, unknown>[] = [];

      for (let i = 0; i < count; i++) {
        records.push(generator());
      }

      console.log(JSON.stringify(records, null, 2));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logError(msg);
      process.exit(1);
    }
  });

// ─── seed command ─────────────────────────────────────────────────────────────
// Seeds data into a database. If the table doesn't exist, asks to create it.
program
  .command('seed <model> <count>')
  .description('Seed fake data into a database table. Asks to create the table if it does not exist.')
  .requiredOption('--connection <url>', 'Database connection URL (e.g. postgresql://user:pass@localhost:5432/mydb)')
  .option('--schema <path>', 'Path to a custom JSON schema file')
  .option(
    '--batch-size <n>',
    'Number of records per batch (default: 100)',
    (val: string) => {
      const n = parseInt(val, 10);
      if (isNaN(n) || n < 1) throw new InvalidArgumentError('--batch-size must be a positive integer');
      return n;
    }
  )
  .action(async (model: string, countArg: string, opts: {
    connection: string;
    schema?: string;
    batchSize?: number;
  }) => {
    try {
      await runSeed(model, countArg, opts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logError(msg);
      process.exit(1);
    }
  });

async function runSeed(
  model: string,
  countArg: string,
  opts: { connection: string; schema?: string; batchSize?: number }
): Promise<void> {
  const config = loadConfig();
  const count = parseInt(countArg, 10);
  if (isNaN(count) || count < 1) {
    throw new Error(`Invalid count: "${countArg}". Must be a positive integer.`);
  }

  const connection = opts.connection;
  const batchSize = opts.batchSize ?? config.batchSize ?? 100;

  const options: SeedOptions = {
    model,
    count,
    connection,
    output: 'insert',
    batchSize,
    schema: opts.schema,
  };

  // Show banner
  let dbLabel = connection.slice(0, 50);
  try {
    const detectedType = detectDbType(connection);
    const url = new URL(
      connection
        .replace('mongodb+srv://', 'https://')
        .replace('mongodb://', 'http://')
        .replace('mysql://', 'http://')
        .replace('postgresql://', 'http://')
        .replace('postgres://', 'http://')
    );
    dbLabel = `${capitalize(String(detectedType))} (${url.hostname}:${url.port || defaultPort(detectedType)}${url.pathname})`;
  } catch { /* ignore */ }

  printBanner({ model, count, dbLabel, output: 'insert' });

  const generator = resolveGenerator(model, opts.schema);

  const adapter = createAdapter(options);
  await adapter.connect();

  // ── Table existence check ────────────────────────────────────────────────
  const exists = await adapter.tableExists(model);
  if (!exists) {
    const tableName = model.toLowerCase();
    logWarn(`Table "${tableName}" does not exist in the database.`);

    const yes = await askYesNo(`  → Create table "${tableName}" now? (y/n): `);
    if (!yes) {
      logError('Seeding aborted — table was not created.');
      await adapter.disconnect();
      process.exit(1);
    }

    // Generate one sample record to infer the schema
    const sample = generator();
    await adapter.createTable(model, sample);
    logInfo(`Table "${tableName}" created successfully.`);
  }

  // ── Seed loop ────────────────────────────────────────────────────────────
  const progress = new SeedProgress(count);
  progress.start();

  const startTime = Date.now();
  let totalInserted = 0;
  let errors = 0;

  for (const batch of generateBatches(generator, count, batchSize)) {
    try {
      await adapter.insertBatch(model, batch);
      totalInserted += batch.length;
    } catch (batchErr) {
      errors++;
      const msg = batchErr instanceof Error ? batchErr.message : String(batchErr);
      progress.stop();
      logError(`Batch error: ${msg}`);
      progress.start();
    }
    progress.increment(batch.length);
  }

  progress.stop();
  await adapter.disconnect();

  printSummary({ model, count: totalInserted, elapsedMs: Date.now() - startTime, errors });
}

// ─── generate command (original) ──────────────────────────────────────────────
program
  .command('generate [model] [count]')
  .description('Generate and seed fake data for a built-in or custom model.')
  .option(
    '--db <type>',
    'Database type: postgres | mysql | mongo (auto-detected from connection URL if omitted)'
  )
  .option(
    '--connection <url>',
    'Database connection URL (overrides DATABASE_URL in .env)'
  )
  .option(
    '--output <mode>',
    'Output mode: insert | json | sql | csv (default: insert)',
    'insert'
  )
  .option(
    '--batch-size <n>',
    'Number of records per batch (default: 100)',
    (val: string) => {
      const n = parseInt(val, 10);
      if (isNaN(n) || n < 1) throw new InvalidArgumentError('--batch-size must be a positive integer');
      return n;
    }
  )
  .option(
    '--schema <path>',
    'Path to a custom JSON schema file'
  )
  .option(
    '--ref <ref>',
    'Relationship reference in format <model>:<field> (e.g. users:userId)',
    (val: string) => {
      if (!val.includes(':')) {
        throw new InvalidArgumentError('--ref must be in format <model>:<field>, e.g. users:userId');
      }
      return val;
    }
  )
  .action(async (modelArg: string | undefined, countArg: string | undefined, opts: {
    db?: string;
    connection?: string;
    output?: string;
    batchSize?: number;
    schema?: string;
    ref?: string;
  }) => {
    try {
      await runGenerate(modelArg, countArg, opts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logError(msg);
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List all available built-in model templates.')
  .action(() => {
    const models = ['users', 'products', 'orders', 'posts', 'addresses'];
    console.log('\n  🌱 seed-master — Built-in Models\n');
    models.forEach((m) => console.log(`     • ${m}`));
    console.log('\n  Use --schema <path> for custom models.\n');
  });

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Prompt the user with a yes/no question. Returns true if they answer y/yes.
 */
function askYesNo(question: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase() === 'y' || answer.trim().toLowerCase() === 'yes');
    });
  });
}

async function runGenerate(
  modelArg: string | undefined,
  countArg: string | undefined,
  opts: {
    db?: string;
    connection?: string;
    output?: string;
    batchSize?: number;
    schema?: string;
    ref?: string;
  }
): Promise<void> {
  const config = loadConfig();

  let model: string;
  if (opts.schema) {
    model = modelArg ?? 'custom';
  } else {
    if (!modelArg) {
      throw new Error('Model name is required. Usage: seed-master generate <model> <count>');
    }
    model = modelArg;
  }

  const rawCount = countArg ?? '10';
  const count = parseInt(rawCount, 10);
  if (isNaN(count) || count < 1) {
    throw new Error(`Invalid count: "${rawCount}". Must be a positive integer.`);
  }

  const output = parseOutputMode(opts.output ?? config.defaultOutput ?? 'insert');
  const batchSize = opts.batchSize ?? config.batchSize ?? 100;
  const connection = opts.connection ?? config.connection;
  const dbType: DbType | undefined = opts.db ? parseDbType(opts.db) : config.db;

  const options: SeedOptions = {
    model,
    count,
    db: dbType,
    connection,
    output,
    batchSize,
    schema: opts.schema,
    ref: opts.ref,
  };

  let dbLabel = 'N/A (file output)';
  if (output === 'insert') {
    if (!connection) {
      throw new Error(
        'No connection URL found.\n' +
        'Set DATABASE_URL in .env, use --connection <url>, or set connection in seed-master.config.json.\n' +
        'Use --output json|sql|csv for file output without a database.'
      );
    }
    try {
      const detectedType = dbType ?? detectDbType(connection);
      const url = new URL(connection.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://').replace('mysql://', 'http://').replace('postgresql://', 'http://').replace('postgres://', 'http://'));
      dbLabel = `${capitalize(String(detectedType))} (${url.hostname}:${url.port || defaultPort(detectedType)}${url.pathname})`;
    } catch {
      dbLabel = connection.slice(0, 40) + '...';
    }
  }

  printBanner({ model, count, dbLabel, output });

  const generator = resolveGenerator(model, opts.schema);

  let refIds: unknown[] | undefined;
  let refField: string | undefined;

  if (opts.ref && output === 'insert') {
    const [refModel, refFieldName] = opts.ref.split(':');
    refField = refFieldName;

    logInfo(`Fetching existing IDs from "${refModel}" for --ref ${opts.ref}...`);

    const refAdapter = createAdapter({ ...options, model: refModel });
    await refAdapter.connect();
    refIds = await refAdapter.fetchIds(refModel);
    await refAdapter.disconnect();

    if (refIds.length === 0) {
      logWarn(`No records found in "${refModel}". ${refField} will use random UUIDs as fallback.`);
    } else {
      logInfo(`Found ${refIds.length} existing IDs in "${refModel}".`);
    }
  }

  let jsonWriter: JsonWriter | undefined;
  let sqlWriter: SqlWriter | undefined;
  let csvWriter: CsvWriter | undefined;
  let adapter = output === 'insert' ? createAdapter(options) : undefined;

  if (output === 'json') jsonWriter = new JsonWriter(model);
  if (output === 'sql') sqlWriter = new SqlWriter(model);
  if (output === 'csv') csvWriter = new CsvWriter(model);

  if (adapter) {
    await adapter.connect();
  }

  const progress = new SeedProgress(count);
  progress.start();

  const startTime = Date.now();
  let totalInserted = 0;
  let errors = 0;

  for (const batch of generateBatches(generator, count, batchSize, refIds, refField)) {
    try {
      if (adapter) {
        await adapter.insertBatch(model, batch);
      } else if (jsonWriter) {
        jsonWriter.appendBatch(batch);
      } else if (sqlWriter) {
        sqlWriter.appendBatch(batch);
      } else if (csvWriter) {
        csvWriter.appendBatch(batch);
      }
      totalInserted += batch.length;
    } catch (batchErr) {
      errors++;
      const msg = batchErr instanceof Error ? batchErr.message : String(batchErr);
      // Don't crash on individual batch errors — log and continue
      progress.stop();
      logError(`Batch error: ${msg}`);
      progress.start();
    }

    progress.increment(batch.length);
  }

  progress.stop();

  jsonWriter?.flush();
  sqlWriter?.flush();
  csvWriter?.flush();

  if (adapter) {
    await adapter.disconnect();
  }

  const outputPath =
    jsonWriter?.outputPath ?? sqlWriter?.outputPath ?? csvWriter?.outputPath;

  const elapsedMs = Date.now() - startTime;

  printSummary({
    model,
    count: totalInserted,
    elapsedMs,
    outputPath,
    errors,
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function defaultPort(db: DbType | undefined): number {
  switch (db) {
    case 'postgres': return 5432;
    case 'mysql': return 3306;
    case 'mongo': return 27017;
    default: return 0;
  }
}

program.parseAsync(process.argv).catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  logError(msg);
  process.exit(1);
});
