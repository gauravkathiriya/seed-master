import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = 'seed-output';

export class CsvWriter {
  private filePath: string;
  private fileStream: fs.WriteStream;
  private headerWritten = false;

  constructor(private readonly model: string) {
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    this.filePath = path.join(OUTPUT_DIR, `${model.toLowerCase()}.csv`);
    this.fileStream = fs.createWriteStream(this.filePath, { encoding: 'utf-8' });
  }

  appendBatch(records: Record<string, unknown>[]): void {
    if (records.length === 0) return;

    const columns = Object.keys(records[0]);

    if (!this.headerWritten) {
      this.fileStream.write(columns.map((c) => this.escapeCsvField(c)).join(',') + '\r\n');
      this.headerWritten = true;
    }

    for (const record of records) {
      const row = columns
        .map((col) => this.escapeCsvField(this.serializeValue(record[col])))
        .join(',');
      this.fileStream.write(row + '\r\n');
    }
  }

  flush(): void {
    this.fileStream.end();
  }

  get outputPath(): string {
    return path.resolve(this.filePath);
  }

  private serializeValue(value: unknown): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  private escapeCsvField(value: string): string {
    if (/[",\r\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
