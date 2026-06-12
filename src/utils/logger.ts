import chalk from 'chalk';
let _version = '1.0.0';

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pkg = require('../../package.json') as { version: string };
  _version = pkg.version;
} catch {
  // fallback
}

export const VERSION = _version;

const brand = chalk.hex('#7C3AED');
const accent = chalk.hex('#10B981');
const muted = chalk.hex('#6B7280');
const warn = chalk.hex('#F59E0B');
const err = chalk.hex('#EF4444');
const info = chalk.hex('#3B82F6');

export function printBanner(options: {
  model: string;
  count: number;
  dbLabel: string;
  output: string;
}): void {
  const { model, count, dbLabel, output } = options;

  console.log('');
  console.log(brand.bold(`  🌱 seed-master`) + muted(` v${VERSION}`));
  console.log(muted('  ' + '─'.repeat(40)));
  console.log(`  ${muted('📦 Model    :')} ${chalk.white.bold(model)}`);
  console.log(`  ${muted('🗄️  Database :')} ${info(dbLabel)}`);
  console.log(`  ${muted('📊 Count    :')} ${chalk.white(count.toLocaleString())} records`);
  console.log(`  ${muted('📤 Output   :')} ${chalk.white(output)}`);
  console.log(muted('  ' + '─'.repeat(40)));
  console.log('');
}

export function printSummary(options: {
  model: string;
  count: number;
  elapsedMs: number;
  outputPath?: string;
  errors: number;
}): void {
  const { model, count, elapsedMs, outputPath, errors } = options;
  const seconds = (elapsedMs / 1000).toFixed(2);

  console.log('');
  if (errors === 0) {
    console.log(accent.bold(`  ✅ Done in ${seconds}s`));
  } else {
    console.log(warn.bold(`  ⚠️  Done in ${seconds}s with ${errors} error(s)`));
  }

  console.log(`     ${muted('→')} ${chalk.white(count.toLocaleString())} ${model} inserted`);

  if (outputPath) {
    console.log(`     ${muted('→')} ${muted('Saved to:')} ${chalk.cyan(outputPath)}`);
  }
  console.log('');
}

export function logInfo(message: string): void {
  console.log(`  ${info('ℹ')} ${message}`);
}

export function logSuccess(message: string): void {
  console.log(`  ${accent('✓')} ${message}`);
}

export function logWarn(message: string): void {
  console.log(`  ${warn('⚠')} ${message}`);
}

export function logError(message: string): void {
  console.error(`  ${err('✖')} ${chalk.red(message)}`);
}

export function logStep(label: string, value: string): void {
  console.log(`  ${muted(label)} ${chalk.white(value)}`);
}
