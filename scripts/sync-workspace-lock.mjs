// After a simultaneous workspace bump, Bun 1.4.2 can refresh both package
// versions but leave the previous Core range in the functions entry. Resolve
// again only when workspace metadata still differs from the manifests.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const manifest = (path) => JSON.parse(readFileSync(path, 'utf8'));
const packages = manifest('package.json').workspaces.map((dir) => [
  dir,
  manifest(dir + '/package.json'),
]);

function mismatches() {
  const { workspaces } = Bun.JSONC.parse(readFileSync('bun.lock', 'utf8'));
  return packages.flatMap(([dir, pkg]) =>
    ['name', 'version', 'dependencies']
      .filter((key) => !isDeepStrictEqual(workspaces[dir]?.[key] ?? {}, pkg[key] ?? {}))
      .map((key) => dir + '.' + key)
  );
}

if (!process.argv.includes('--check')) {
  const resolve = () =>
    execFileSync(process.execPath, ['install', '--lockfile-only'], { stdio: 'inherit' });
  resolve();
  if (mismatches().length) resolve();
}
const stale = mismatches();
if (stale.length) throw new Error('Stale bun.lock fields in ' + stale.join(', '));
