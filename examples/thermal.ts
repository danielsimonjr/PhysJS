import { readFileSync } from 'node:fs';
import {
  createSparseStructure,
  loadContinuum,
  stepSparseThermal,
  solveSparseThermal,
  solveThermoelastic,
  thermalResponse,
  thermoelasticStress,
} from '@danielsimonjr/physjs';

const heat = loadContinuum(readFileSync(new URL('thermal.yaml', import.meta.url), 'utf8'), 'yaml');
if (heat.type !== 'sparse-thermal') throw new Error('Expected a sparse thermal field');
// A 100 mm aluminum tetrahedron restrained against rigid motion only.
const part = createSparseStructure({
  gravity: [0, 0, 0],
  nodes: Array.from(heat.temperature, (_, i) => ({
    position: Array.from(heat.rest.subarray(3 * i, 3 * i + 3)),
    fixed: [i === 0, i <= 1, i <= 2],
  })),
  elements: [
    { type: 'tetra', nodes: heat.elements[0]!.nodes, density: 2700, young: 69e9, poisson: 0.33 },
  ],
});
const expansion = { coefficient: 23e-6, referenceTemperature: 293 };
// Mechanical equilibration is much faster than heating. Compute the
// quasi-static distortion first after 60 s, then at thermal equilibrium.
for (const steady of [false, true]) {
  if (!steady) for (let i = 0; i < 59; i++) stepSparseThermal(heat, 1);
  const balance = steady ? solveSparseThermal(heat) : stepSparseThermal(heat, 1);
  solveThermoelastic(part, heat, expansion);
  console.log({
    state: steady ? 'steady' : 'after 60 s',
    meanK: thermalResponse(heat, 0).temperature,
    expansionMicrons: part.displacement[3]! * 1e6,
    coldCornerStressMPa:
      thermoelasticStress(part, heat, 0, expansion, [0, 0, 0]).stress[0]![0]! / 1e6,
    thermostatWatts: balance.reactionPower,
    imbalanceWatts: balance.balance,
  });
}
