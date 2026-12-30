import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  hexaFaceForces,
  hexaPoint,
  hexaStressAt,
  solveSparseStatic,
  structureEnergy,
} from '@danielsimonjr/physjs';

// A 2 m cantilever of 200 × 200 mm square section, Young's modulus
// 1.2 MPa and zero Poisson ratio. The clamped face is at x=0.
const part = loadContinuum(readFileSync(new URL('hexa20-bending.json', import.meta.url), 'utf8'));
if (part.type !== 'sparse-structure') throw new Error('Expected sparse structure');
const e = part.elements[0]!;
const curvature = 0.01;
// Pure bending by a linearly varying normal traction on the +r face.
const force = hexaFaceForces(part, 0, 1, (p) => [-e.young * curvature * p[2]!, 0, 0]);
for (const [a, i] of e.nodes.entries()) part.load.set(force.subarray(3 * a, 3 * a + 3), 3 * i);
const linear = solveSparseStatic(part, { relativeTolerance: 1e-10 });
console.log({
  tipDeflectionMm: hexaPoint(part, 0, [1, 0, 0]).displacement[2]! * 1000,
  topFiberPa: hexaStressAt(part, 0, [0, 0, 1]).stress[0]![0],
  strainEnergyJ: structureEnergy(part).elastic,
  residualN: linear.residual,
});
