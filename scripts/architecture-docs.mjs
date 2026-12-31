/** Generate the architecture reports and check the written guides without storing changing counts. */
// PhysJS version of fourJS scripts/architecture-docs.mjs (fourJS #1994).
// repo-tools map writes its reports into docs/architecture, next to the hand-written guides,
// and rewrites stale Verification values in those guides. The guides store the word
// "generated" instead of each count, so map and check save the guides and restore them.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = 'docs/architecture';

/** Every file that repo-tools map writes for this repository. */
export const generatedReports = [
  'DEPENDENCY_GRAPH.md',
  'FILE_INVENTORY.md',
  'TEST_COVERAGE.md',
  'dependency-graph.json',
  'dependency-graph.yaml',
  'dependency-layers.json',
  'dependency-summary.compact.json',
  'duplicate-symbols.json',
  'duplicate-symbols.md',
  'file-inventory.json',
  'package-export-surfaces.json',
  'test-coverage.json',
  'unused-analysis.json',
  'unused-analysis.md',
];

const cli = fileURLToPath(import.meta.resolve('@danielsimonjr/repo-tools/dist/cli.js'));

function runRepoTools(args) {
  const result = spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

const noVerification = '<!-- repo-map:no-verification -->';

/** The hand-written guides: the Markdown files in the folder without the generated banner. */
function writtenGuides() {
  const saved = new Map();
  for (const name of readdirSync(folder)
    .filter((n) => n.toLowerCase().endsWith('.md'))
    .sort()) {
    const path = join(folder, name);
    const content = readFileSync(path);
    if (
      !content
        .toString('utf8')
        .split(/\r?\n/)
        .some((line) => line.trim() === noVerification)
    )
      saved.set(name, content);
  }
  return saved;
}

/** Run repo-tools map, then put the hand-written guides back exactly as they were. */
function generate() {
  const saved = writtenGuides();
  let status;
  try {
    status = runRepoTools(['map', '.', '--out=' + folder]);
  } finally {
    for (const [name, content] of saved) writeFileSync(join(folder, name), content);
  }
  if (status !== 0) return status;
  const missing = generatedReports.filter((name) => !existsSync(join(folder, name)));
  if (missing.length) {
    console.error('repo-tools map did not write: ' + missing.join(', '));
    return 1;
  }
  return 0;
}

const mode = process.argv[2];
if (mode === 'map') {
  process.exitCode = generate();
} else if (mode === 'check') {
  process.exitCode = generate();
  if (process.exitCode === 0) {
    // Check copies inside the repository, because repo-tools resolves --docs relative to the root.
    const scratch = mkdtempSync('.architecture-check-');
    try {
      const stats = JSON.parse(
        readFileSync(join(folder, 'dependency-graph.json'), 'utf8')
      ).statistics;
      let filled = 0;
      const skipped = [];
      for (const [name, content] of writtenGuides()) {
        const lines = content
          .toString('utf8')
          .split('\n')
          .flatMap((line) => {
            const match = /^(\|\s*(\w+)\s*\|\s*)generated(\s*\|[^|]*\|[^\r]*\r?)$/.exec(line);
            if (!match) return [line];
            // repo-tools cannot verify these two counts while cycle enumeration is truncated
            // (circularDepsTruncated): it reports them as failures whatever value they hold.
            // Leave them out of the checked copy only while the fresh graph says so.
            if (
              stats.circularDepsTruncated === true &&
              (match[2] === 'runtimeCircularDeps' || match[2] === 'typeOnlyCircularDeps')
            ) {
              skipped.push(name + ': ' + match[2]);
              return [];
            }
            const value = stats[match[2]];
            if (typeof value !== 'number')
              throw new Error(name + ': no generated value for claim ' + match[2]);
            filled++;
            return [match[1] + value + match[3]];
          });
        writeFileSync(join(scratch, name), lines.join('\n'));
      }
      if (filled === 0) {
        console.error('No "| claim | generated |" rows found in the guides of ' + folder);
        process.exitCode = 1;
      } else {
        console.log('Filled ' + filled + ' generated verification values from a fresh graph.');
        for (const s of skipped) console.log('Not checked, cycle enumeration truncated: ' + s);
        process.exitCode = runRepoTools(['check', '.', '--docs=' + scratch]);
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
} else {
  console.error('Usage: node scripts/architecture-docs.mjs <map|check>');
  process.exitCode = 1;
}
