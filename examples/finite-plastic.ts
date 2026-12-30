import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseFinitePlastic,
  sparseFinitePlasticResponse,
} from '@danielsimonjr/physjs';

const text = readFileSync(new URL('finite-plastic.yaml', import.meta.url), 'utf8');
const model = loadContinuum(text, 'yaml');
if (model.type !== 'sparse-finite-plastic') throw Error('Expected a finite plasticity model');

// Load the x tip to a Kirchhoff stress of 50 Pa, then remove the force.
for (const force of [model.load[3]!, 0]) {
  model.load[3] = force;
  const report = solveSparseFinitePlastic(model, { steps: 8 });
  const state = sparseFinitePlasticResponse(model);
  const element = state.elements[0]!;
  console.log({
    force,
    residual: report.residual,
    length: 1 + model.displacement[3]!,
    kirchhoff: element.kirchhoff[0]![0],
    cauchy: element.stress[0]![0],
    plasticStrain: element.equivalentPlasticStrain,
    dissipated: state.dissipated,
  });
}
