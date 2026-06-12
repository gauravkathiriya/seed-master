import cliProgress from 'cli-progress';
import chalk from 'chalk';

export class SeedProgress {
  private bar: cliProgress.SingleBar;
  private current = 0;

  constructor(private readonly total: number) {
    this.bar = new cliProgress.SingleBar(
      {
        format:
          `  Seeding... ${chalk.hex('#7C3AED')('{bar}')} ` +
          `${chalk.white('{percentage}%')} ${chalk.hex('#6B7280')('|')} ` +
          `${chalk.white('{value}/{total}')} records ` +
          `${chalk.hex('#6B7280')('[ETA: {eta}s]')}`,
        barCompleteChar: '█',
        barIncompleteChar: '░',
        hideCursor: true,
        clearOnComplete: false,
        stopOnComplete: true,
        barsize: 30,
      },
      cliProgress.Presets.shades_classic
    );
  }

  start(): void {
    this.bar.start(this.total, 0);
  }

  increment(batchSize: number): void {
    this.current += batchSize;
    this.bar.update(this.current);
  }

  stop(): void {
    this.bar.stop();
  }
}
