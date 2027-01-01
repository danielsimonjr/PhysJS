import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-reference.mjs', import.meta.url));
const crossFolderLink = '[Target](../target/Target.md)\n';

function runCheck(t, pages) {
  const root = mkdtempSync(join(tmpdir(), 'physjs-reference-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  for (const [relativePath, text] of Object.entries(pages)) {
    const file = join(root, relativePath);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }

  const result = spawnSync(process.execPath, [checker, '--root', root], { encoding: 'utf8' });
  assert.ifError(result.error);
  return result;
}

test('accepts a valid cross-folder link', (t) => {
  const result = runCheck(t, {
    'source/Source.md': crossFolderLink,
    'target/Target.md': '# Target\n',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Checked 2 Markdown pages, 1 internal links/);
});

test('rejects a broken cross-folder link', (t) => {
  const result = runCheck(t, { 'source/Source.md': crossFolderLink });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /1 dead internal links:/);
  assert.match(result.stderr, /DEAD: source\/Source\.md: \.\.\/target\/Target\.md/);
});

for (const ellipsis of ['...', '…']) {
  test('rejects a TypeScript signature truncated with ' + ellipsis, (t) => {
    const signature = 'export type Result = { value: ' + ellipsis;
    const page = ['### TypeScript signatures', '', '```ts', signature, '```', ''].join('\n');
    const result = runCheck(t, { 'types/Result.md': page });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /1 truncated type signatures:/);
    assert.ok(result.stderr.includes('TRUNCATED: types/Result.md:4: ' + signature));
  });
}
