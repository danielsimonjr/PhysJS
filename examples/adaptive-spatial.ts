import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  spatialBeamRotation,
  spatialShellRotation,
  stepAdaptive,
} from '@danielsimonjr/physjs';

// The YAML beam carries both a world force and a rotating tip torque.
const beam = loadContinuum(
  readFileSync(new URL('spatial-beam.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (beam.type !== 'spatial-beam') throw Error('Expected spatial beam');
const loaded = stepAdaptive(beam, 0.02, { relativeTolerance: 1e-3 });
console.log('Beam at 20 ms', {
  accepted: loaded.accepted,
  rejected: loaded.rejected,
  displacement: beam.displacement.slice(-3),
  rotation: spatialBeamRotation(beam, 4),
});

// This four-panel strip uses the sparse LU solver within each implicit stage.
const panel = loadContinuum(
  readFileSync(new URL('sparse-spatial-shell.json', import.meta.url), 'utf8')
);
if (panel.type !== 'sparse-spatial-shell') throw Error('Expected sparse spatial shell');
const report = stepAdaptive(panel, 0.01, {
  relativeTolerance: 0.01,
  newton: { linear: { ordering: 'NATURAL' } },
});
console.log('Strip at 10 ms', {
  accepted: report.accepted,
  rejected: report.rejected,
  displacement: panel.displacement.slice(-3),
  rotation: spatialShellRotation(panel, 9),
});
