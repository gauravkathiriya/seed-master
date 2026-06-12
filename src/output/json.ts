import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = 'seed-output';

export class JsonWriter {
  private filePath: string;
  private allRecords: Record<string, unknown>[] = [];

  constructor(private readonly model: string) {
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    this.filePath = path.join(OUTPUT_DIR, `${model.toLowerCase()}.json`);
  }

  appendBatch(records: Record<string, unknown>[]): void {
    this.allRecords.push(...records);
  }

  flush(): void {
    fs.writeFileSync(this.filePath, JSON.stringify(this.allRecords, null, 2), 'utf-8');
  }

  get outputPath(): string {
    return path.resolve(this.filePath);
  }

  get recordCount(): number {
    return this.allRecords.length;
  }
}
