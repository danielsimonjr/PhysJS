/** Generate the PhysJS landing page and public API index from the current checkout. */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSite } from './site.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const { workspaces, repository } = json('package.json');
const github = repository.url.replace(/^git\+|\.git$/g, '');
const pkg = json('functions/package.json');
const readme = readFileSync('README.md', 'utf8').replaceAll('\r\n', '\n');
const example = readme.match(/## Quick start\n+```sh\n([\s\S]+?)\n```\n+```ts\n([\s\S]+?)\n```/);
if (!example) throw new Error('Missing install or TypeScript example in README.md');

/** Use the same source analysis as the architecture reports, without changing those files. */
function publicEntries(directory) {
  const group = json(`${directory}/package.json`).name;
  // The two public entry points only re-export relative files within their
  // own package. Scope each map to that package to avoid scanning both twice.
  const entry = 'src/index.ts';
  const scratch = mkdtempSync(join(tmpdir(), 'physjs-api-'));
  const out = join(scratch, 'report');
  try {
    // Map only the public source tree. Walking tests, benchmarks and build
    // output for every page build dominates the cost on a busy runner.
    cpSync(join(directory, 'package.json'), join(scratch, 'package.json'));
    cpSync(join(directory, 'src'), join(scratch, 'src'), { recursive: true });
    execFileSync(process.execPath, [
      fileURLToPath(import.meta.resolve('@danielsimonjr/repo-tools/dist/cli.js')),
      'map',
      scratch,
      `--api-entry=${entry}`,
      '--api-surface=report/api.json',
      '--out=report',
    ]);
    const { symbols, unresolved } = json(join(out, 'api.json'));
    if (unresolved.length || !symbols.length)
      throw new Error(`Incomplete API for ${directory}/${entry}`);
    const entries = symbols.map(
      ({ name, kind, typeParams, params, returnType, summary, declaredIn, line }) => ({
        group,
        name,
        description: summary,
        signature:
          kind === 'function'
            ? `${name}${typeParams ?? ''}(${params})${returnType ? ': ' + returnType : ''}`
            : `${kind} ${name}`,
        href: `${github}/blob/main/${directory}/${declaredIn}#L${line}`,
      })
    );

    // The API report follows relative exports. The graph also lists named exports
    // from a package specifier, including aliases such as CORE_VERSION.
    const graph = json(join(out, 'dependency-graph.json'));
    const local = new Set(symbols.map((symbol) => symbol.name));
    for (const name of graph.modules.src[entry].exports) {
      if (!local.has(name))
        entries.push({ group, name, href: `${github}/blob/main/${directory}/${entry}` });
    }
    return entries;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

writeSite(process.argv[2] ?? 'site', {
  name: 'PhysJS',
  pitch: pkg.description,
  github,
  docs: `${github}/tree/main/docs`,
  npm: `https://www.npmjs.com/package/${pkg.name}`,
  features: [
    [
      'Rigid bodies',
      'Simulate 2D and 3D motion with collisions, friction, restitution and joints.',
    ],
    [
      'Scenarios',
      'Load bodies, colliders and joints from JSON or YAML. Replay a run from a snapshot.',
    ],
    ['Integration', 'Step the world in TypeScript or use the AssemblyScript WebAssembly kernel.'],
  ],
  install: example[1],
  quickStart: example[2],
  entries: workspaces.flatMap(publicEntries),
});
