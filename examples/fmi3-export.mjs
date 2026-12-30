// Optional packager for trusted rigid and reduced scenarios on Linux x86-64. Run with Bun.
import { execFileSync } from 'node:child_process';
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  rmSync,
  constants,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadScenario, exportFmi3Scenario, exportFmi3ModelExchange } from '@danielsimonjr/physjs';

const here = dirname(fileURLToPath(import.meta.url));
const [source, ports, output, backend = 'ts'] = process.argv.slice(2);
if (!source || !ports || !output?.endsWith('.fmu') || !['ts', 'wasm', 'me'].includes(backend))
  throw Error(
    'Usage: bun fmi3-export.mjs scenario.json|scenario.yaml ports.json output.fmu [ts|wasm|me]'
  );
if (process.platform !== 'linux' || process.arch !== 'x64' || !process.env.FMI3_INCLUDE_DIR)
  throw Error('Expected Linux x86-64 and FMI3_INCLUDE_DIR with the FMI 3.0 C headers');
const include = resolve(process.env.FMI3_INCLUDE_DIR);
const text = (file) => readFileSync(file, 'utf8');
const { scenario } = loadScenario(text(source), /\.ya?ml$/i.test(source) ? 'yaml' : 'json');
const options = JSON.parse(text(ports));
const model = (backend === 'me' ? exportFmi3ModelExchange : exportFmi3Scenario)(scenario, options);
const temp = mkdtempSync(join(tmpdir(), 'physjs-fmu-'));
try {
  const dir = join(temp, 'unit'),
    resources = join(dir, 'resources'),
    lib = join(dir, 'binaries/x86_64-linux');
  for (const path of [lib, resources, join(dir, 'documentation')])
    mkdirSync(path, { recursive: true });
  writeFileSync(join(dir, 'modelDescription.xml'), model.modelDescriptionXml);
  writeFileSync(join(resources, 'model.json'), JSON.stringify({ scenario, options, backend }));
  const meta = join(temp, 'bundle.json');
  execFileSync(
    process.execPath,
    [
      'build',
      '--target=node',
      '--format=esm',
      '--minify',
      '--metafile=' + meta,
      '--outfile=' + join(resources, 'worker.mjs'),
      'fmi3-worker.mjs',
    ],
    { cwd: here, stdio: 'inherit' }
  );

  // Preserve notices for the actual inputs to the worker bundle, including MathTS.
  const notices = new Set();
  for (const file of Object.keys(JSON.parse(text(meta)).inputs)) {
    let path = dirname(resolve(here, file));
    while (true) {
      try {
        notices.add(text(join(path, 'LICENSE')));
        break;
      } catch (err) {
        if (err.code !== 'ENOENT' || dirname(path) === path) throw err;
      }
      path = dirname(path);
    }
  }
  for (const name of ['fmi3PlatformTypes.h', 'fmi3FunctionTypes.h', 'fmi3Functions.h']) {
    const copyright = text(join(include, name)).match(/\/\*[^]*?Copyright[^]*?\*\//i)?.[0];
    if (!copyright) throw Error('Missing FMI license in ' + name);
    notices.add(copyright);
  }
  writeFileSync(join(dir, 'documentation/licenses.txt'), [...notices].join('\n\n'));
  writeFileSync(
    join(dir, 'documentation/README.txt'),
    'PhysJS ' +
      (backend === 'me' ? 'model exchange' : backend + ' co-simulation') +
      '. Requires Linux x86-64, glibc 2.34+ and Node.js 24 on PATH.\nUse trusted FMUs and trusted serialized states only. Each instance launches one local Node process.\n'
  );

  // Some importers resolve all entry points, even for unsupported FMI interfaces.
  // Keep the exact prototypes from the official standard and never advertise those features.
  const bridge = join(here, 'fmi3-bridge.c');
  const body = text(bridge);
  const types = text(join(include, 'fmi3FunctionTypes.h')).replace(/\/\*[^]*?\*\//g, '');
  const stubs = [];
  for (const [, kind, name, args] of types.matchAll(
    /typedef\s+(fmi3Status|fmi3Instance)\s+(fmi3\w+)TYPE\s*(\([^;]*\))\s*;/g
  )) {
    if (body.includes(kind + ' ' + name + '(')) continue;
    stubs.push(
      kind +
        ' ' +
        name +
        args +
        ' { return ' +
        (kind === 'fmi3Status' ? 'fmi3Error' : 'NULL') +
        '; }'
    );
  }
  if (!stubs.some((s) => s.includes('fmi3InstantiateScheduledExecution(')))
    throw Error('Incompatible FMI 3.0 header');
  writeFileSync(join(temp, 'unsupported.inc'), stubs.join('\n'));
  execFileSync(
    'cc',
    [
      '-std=c11',
      '-O2',
      '-fPIC',
      '-shared',
      '-Wall',
      '-Werror',
      '-Wl,-z,defs,-Bsymbolic-functions',
      '-I',
      include,
      '-I',
      temp,
      bridge,
      '-o',
      join(lib, model.description.modelIdentifier + '.so'),
    ],
    { stdio: 'inherit' }
  );
  const archive = join(temp, 'model.zip');
  execFileSync(
    'zip',
    ['-q', '-X', '-r', archive, 'modelDescription.xml', 'resources', 'binaries', 'documentation'],
    { cwd: dir }
  );
  copyFileSync(archive, output, constants.COPYFILE_EXCL);
  console.log(
    'Created',
    basename(output),
    'with',
    model.description.variables.length,
    'scalar variables'
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
