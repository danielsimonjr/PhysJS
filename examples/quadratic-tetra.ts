import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseStatic,
  solveSparseSolid,
  tetraPoint,
  tetraVolume,
  tetraStressAt,
  tetraFaceForces,
  solidStressAt,
} from '@danielsimonjr/physjs';

function example(file: string) {
  return loadContinuum(
    readFileSync(new URL(file, import.meta.url), 'utf8'),
    file.endsWith('.yaml') ? 'yaml' : 'json'
  );
}

// Only the corners are clamped. Recover the response at the AB midside node.
const linear = example('quadratic-tetra.yaml');
if (linear.type !== 'sparse-structure') throw Error('Expected a linear structure');
solveSparseStatic(linear);
console.log({
  edgeDisplacement: tetraPoint(linear, 0, [0.5, 0, 0]).displacement,
  stressAtAB: tetraStressAt(linear, 0, [0.5, 0, 0]).stress,
});

// Load every curved face with a dead pressure of 240 Pa per reference area.
const solid = example('curved-tetra.json');
if (solid.type !== 'sparse-solid') throw Error('Expected a hyperelastic model');
const cell = solid.elements[0]!;
for (let face = 0; face < 4; face++) {
  const loads = tetraFaceForces(solid, 0, face, 240);
  for (const [a, id] of cell.nodes.entries())
    for (let j = 0; j < 3; j++) solid.load[3 * id + j]! += loads[3 * a + j]!;
}
const report = solveSparseSolid(solid, { steps: 4 });
const center = solidStressAt(solid, 0, [0.25, 0.25, 0.25]);
console.log({
  referenceVolume: cell.volume,
  currentVolume: tetraVolume(solid, 0),
  stretch: center.deformation[0]![0],
  residual: report.residual,
});
