import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseFinitePlastic,
  sparseFinitePlasticResponse,
  tetraPoint,
} from '@danielsimonjr/physjs';

// Deflect one free midside node on a curved cell, then remove the load.
const model = loadContinuum(
  readFileSync(new URL('quadratic-plastic.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (model.type !== 'sparse-finite-plastic') throw Error('Expected a finite plasticity model');
const samples = model.elements[0]!.quadratic!.integration;
for (const phase of ['loaded', 'released']) {
  if (phase === 'released') model.load.fill(0);
  solveSparseFinitePlastic(model, { steps: 4 });
  const result = sparseFinitePlasticResponse(model);
  const sites = result.elements[0]!.points!;
  const strain = sites.map((p) => p.equivalentPlasticStrain);
  const peak = Math.max(...strain);
  const location = samples[strain.indexOf(peak)]!.coordinates!;
  console.log({
    phase,
    deflectionMetres: model.displacement[13],
    yieldedSites: strain.filter((a) => a > 0).length,
    peakPlasticStrain: peak,
    referencePosition: tetraPoint(model, 0, location).rest,
    dissipatedJoules: result.dissipated,
  });
}
