import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const cli = join(dirname(require.resolve('@jazzer.js/core/package.json')), 'dist/cli.js');
const types = ['string', 'number', 'decimal', 'integer', 'boolean', 'date', 'array', 'object'];
const [selection = 'all', ...options] = process.argv.slice(2);

if (selection !== 'all' && !types.includes(selection)) {
  console.error(`Tipo desconocido: ${selection}. Usa all o ${types.join(', ')}.`);
  process.exit(1);
}

const separator = options.indexOf('--');
const jazzerOptions = separator === -1 ? options : options.slice(0, separator);
const engineOptions = separator === -1 ? [] : options.slice(separator + 1);
const regression = jazzerOptions.includes('--mode=regression');
const hasBudget = engineOptions.some((option) => /^-(runs|max_total_time)=/.test(option));

for (const type of selection === 'all' ? types : [selection]) {
  const corpus = join(root, 'fuzz/.generated', type);
  const artifacts = join(root, 'fuzz/artifacts', type);
  mkdirSync(corpus, { recursive: true });
  mkdirSync(artifacts, { recursive: true });
  console.log(`\nFuzzing: ${type}`);
  const result = spawnSync(process.execPath, [
    cli,
    `fuzz/${type}.fuzz.js`,
    `fuzz/.generated/${type}`,
    'fuzz/seeds/common',
    `fuzz/seeds/${type === 'decimal' ? 'number' : type}`,
    // Jazzer matches literal path fragments, using the host's path separator.
    '-i', join(root, 'src'),
    '-e', 'node_modules',
    ...jazzerOptions,
    '--',
    '-max_len=4096',
    `-artifact_prefix=${artifacts}/`,
    ...(!regression && !hasBudget ? ['-runs=1000'] : []),
    ...engineOptions
  ], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
