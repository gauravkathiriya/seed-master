import { MongoClient, Db, Collection } from 'mongodb';
import { DbAdapter } from '../types';

/**
 * MongoDB adapter using the official `mongodb` driver.
 *
 * Uses `insertMany()` per batch.
 * Collection name is derived from the model name (lowercased).
 *
 * Documents are inserted as-is; nested arrays/objects remain as BSON types.
 * JSON-string fields (items, tags) are parsed back to objects before insert.
 */
export class MongoAdapter implements DbAdapter {
  private client: MongoClient;
  private db: Db | null = null;
  private dbName: string;

  constructor(private readonly connectionString: string) {
    this.client = new MongoClient(connectionString);

    // Extract DB name from connection string
    // e.g. mongodb://localhost:27017/mydb → mydb
    try {
      const url = new URL(connectionString.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://'));
      this.dbName = url.pathname.slice(1) || 'seed_master_db';
    } catch {
      this.dbName = 'seed_master_db';
    }
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      this.db = this.client.db(this.dbName);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MongoDB connection failed: ${msg}`);
    }
  }

  // MongoDB collections are created automatically on first insert.
  async tableExists(_model: string): Promise<boolean> {
    return true;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async createTable(_model: string, _sampleRecord: Record<string, unknown>): Promise<void> {
    // No-op for MongoDB — collections are schema-less and auto-created.
  }

  async insertBatch(model: string, records: Record<string, unknown>[]): Promise<void> {
    if (!this.db) throw new Error('MongoDB: not connected');
    if (records.length === 0) return;

    const collectionName = model.toLowerCase();
    const collection: Collection = this.db.collection(collectionName);

    // Parse JSON strings back to objects for proper MongoDB document structure
    const documents = records.map((record) => {
      const doc: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(record)) {
        if (typeof value === 'string') {
          try {
            const parsed = JSON.parse(value);
            // Only replace if parsed value is an array or object
            doc[key] = typeof parsed === 'object' && parsed !== null ? parsed : value;
          } catch {
            doc[key] = value;
          }
        } else {
          doc[key] = value;
        }
      }
      return doc;
    });

    try {
      await collection.insertMany(documents, { ordered: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MongoDB insertMany failed on collection "${collectionName}": ${msg}`);
    }
  }

  async fetchIds(model: string): Promise<unknown[]> {
    if (!this.db) throw new Error('MongoDB: not connected');
    const collectionName = model.toLowerCase();
    const collection: Collection = this.db.collection(collectionName);

    try {
      const docs = await collection.find({}, { projection: { _id: 1 } }).limit(10000).toArray();
      return docs.map((doc) => doc._id?.toString() ?? doc._id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`MongoDB fetchIds failed on collection "${collectionName}": ${msg}`);
    }
  }

  async disconnect(): Promise<void> {
    await this.client.close();
    this.db = null;
  }
}
