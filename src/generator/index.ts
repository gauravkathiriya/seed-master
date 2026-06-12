import fs from 'fs';
import path from 'path';
import { RecordGenerator, ModelSchema } from '../types';
import { resolveFaker } from './faker-resolver';
import { usersGenerator } from './models/users';
import { productsGenerator } from './models/products';
import { ordersGenerator } from './models/orders';
import { postsGenerator } from './models/posts';
import { addressesGenerator } from './models/addresses';

const BUILT_IN_MODELS: Record<string, RecordGenerator> = {
  users: usersGenerator,
  user: usersGenerator,
  products: productsGenerator,
  product: productsGenerator,
  orders: ordersGenerator,
  order: ordersGenerator,
  posts: postsGenerator,
  post: postsGenerator,
  addresses: addressesGenerator,
  address: addressesGenerator,
};

function loadCustomSchema(schemaPath: string): RecordGenerator {
  const resolved = path.resolve(process.cwd(), schemaPath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Schema file not found: ${resolved}`);
  }

  let schema: ModelSchema;
  try {
    const raw = fs.readFileSync(resolved, 'utf-8');
    schema = JSON.parse(raw) as ModelSchema;
  } catch {
    throw new Error(`Failed to parse schema file: ${schemaPath}`);
  }

  if (!schema.fields || typeof schema.fields !== 'object') {
    throw new Error(`Schema file must have a "fields" object: ${schemaPath}`);
  }

  return () => {
    const record: Record<string, unknown> = {};
    for (const [fieldName, fakerPath] of Object.entries(schema.fields)) {
      record[fieldName] = resolveFaker(fakerPath);
    }
    return record;
  };
}

export function resolveGenerator(model: string, schemaPath?: string): RecordGenerator {
  if (schemaPath) {
    return loadCustomSchema(schemaPath);
  }

  const normalizedModel = model.toLowerCase().trim();
  const generator = BUILT_IN_MODELS[normalizedModel];

  if (!generator) {
    const available = Object.keys(BUILT_IN_MODELS)
      .filter((k, i, arr) => arr.indexOf(k) === i) // dedupe aliases
      .join(', ');
    throw new Error(
      `Unknown model: "${model}". Built-in models: ${available}\n` +
      `Use --schema <path> to provide a custom JSON schema.`
    );
  }

  return generator;
}

export function* generateBatches(
  generator: RecordGenerator,
  count: number,
  batchSize: number,
  refIds?: unknown[],
  refField?: string
): Generator<Record<string, unknown>[]> {
  let generated = 0;

  while (generated < count) {
    const currentBatchSize = Math.min(batchSize, count - generated);
    const batch: Record<string, unknown>[] = [];

    for (let i = 0; i < currentBatchSize; i++) {
      const record = generator();

      if (refIds && refIds.length > 0 && refField) {
        const randomRefId = refIds[Math.floor(Math.random() * refIds.length)];
        record[refField] = randomRefId;
      }

      batch.push(record);
    }

    generated += currentBatchSize;
    yield batch;
  }
}

export function listBuiltInModels(): string[] {
  return [...new Set(Object.values(BUILT_IN_MODELS).map(fn => fn.name || fn.toString().slice(0, 20)))];
}

export { BUILT_IN_MODELS };
