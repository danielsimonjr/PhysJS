import { readFileSync } from 'node:fs';
import {
  ancfCableSection,
  ancfCablePointLoad,
  loadContinuum,
  solveSparseAncfCable,
  sparseAncfCableResponse,
  stepAdaptive,
  stepSparseAncfCable,
} from '@danielsimonjr/physjs';

function cable() {
  const model = loadContinuum(
    readFileSync(new URL('ancf-cable.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  if (model.type !== 'sparse-ancf-cable') throw Error('Expected sparse ANCF cable');
  return model;
}

// Static deflection under a tip load, followed by a sudden release.
const model = cable();
const equilibrium = solveSparseAncfCable(model, { steps: 8 });
console.log('Static tip', ancfCableSection(model, 1, 1).position, 'residual', equilibrium.residual);
model.load.fill(0);
const report = stepAdaptive(model, 0.02, { relativeTolerance: 0.005 });
console.log('Released for 20 ms', ancfCableSection(model, 1, 1).position, 'steps', report.accepted);

// Repeat the 1 ms step control from a fresh straight cable.
const pulse = cable();
stepSparseAncfCable(pulse, 0.02, { steps: 20 });
pulse.load.fill(0);
stepSparseAncfCable(pulse, 0.02, { steps: 20 });
console.log('Tip after pulse', ancfCableSection(pulse, 1, 1).position);

// Apply a point force at 75% of the reference length without splitting the mesh.
pulse.load.set(ancfCablePointLoad(pulse, 1, 0.5, [0, 0, -2]));
stepSparseAncfCable(pulse, 0.001);
console.log('Stored energy in J', sparseAncfCableResponse(pulse).strainEnergy);
