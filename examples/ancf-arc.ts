import { readFileSync } from 'node:fs';
import {
  ancfCableSection,
  loadContinuum,
  solveSparseAncfCable,
  sparseAncfCableResponse,
  stepAdaptive,
} from '@danielsimonjr/physjs';

const cable = loadContinuum(
  readFileSync(new URL('ancf-arc.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (cable.type !== 'sparse-ancf-cable') throw Error('Expected sparse ANCF cable');

// The guide restrains out-of-plane motion. The arc starts unloaded.
console.log('Initial midsection', ancfCableSection(cable, 0, 0.5));
solveSparseAncfCable(cable, { steps: 4 });
console.log('Loaded tip in m', ancfCableSection(cable, 0, 1).position);

// Remove the tip load and observe the free decay with material damping.
cable.load.fill(0);
for (let i = 0; i < 5; i++) {
  const step = stepAdaptive(cable, 0.02, { relativeTolerance: 0.002 });
  const energy = sparseAncfCableResponse(cable);
  console.log({
    seconds: cable.time,
    tip: ancfCableSection(cable, 0, 1).position,
    mechanicalJoules: energy.kinetic + energy.potential,
    materialLossWatts: energy.materialPower,
    acceptedSteps: step.accepted,
  });
}
