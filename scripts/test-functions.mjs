// Run non-worker physics tests in parallel with bounded memory, then run the
// worker-spawning test files serially in a fresh process so they never compete
// with parallel test workers for shared runner CPUs or memory and can share
// one idle worker pool across files.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const functionsDir = fileURLToPath(new URL('../functions', import.meta.url));
const testsDir = join(functionsDir, 'tests');
const workerPattern = /\b(?:new\s+(?:globalThis\.)?Worker\s*\(|withIslandWorkers\b)/;

function runBunTest(args) {
  const result = spawnSync(process.execPath, ['test', ...args], {
    cwd: functionsDir,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const cliArgs = process.argv.slice(2);
if (cliArgs.length > 0) {
  runBunTest(['--timeout=30000', '--dots', ...cliArgs]);
  process.exit(0);
}

const rawWorkers = process.env.PHYSJS_TEST_WORKERS;
const workers = rawWorkers === undefined ? 3 : Number(rawWorkers);
if (!Number.isInteger(workers) || workers < 1) {
  throw new RangeError(`PHYSJS_TEST_WORKERS must be a positive integer, got ${rawWorkers}`);
}

const allFiles = readdirSync(testsDir)
  .filter((name) => name.endsWith('.test.ts'))
  .sort();

const parallelFiles = [];
const workerFiles = [];
for (const name of allFiles) {
  const source = readFileSync(join(testsDir, name), 'utf8');
  (workerPattern.test(source) ? workerFiles : parallelFiles).push(`tests/${name}`);
}

if (parallelFiles.length > 0) {
  const parallelFlags = workers > 1 ? [`--parallel=${workers}`, '--no-isolate'] : [];
  runBunTest([...parallelFlags, '--timeout=30000', '--dots', ...parallelFiles]);
}

if (workerFiles.length > 0) {
  runBunTest(['--timeout=30000', '--dots', ...workerFiles]);
}
