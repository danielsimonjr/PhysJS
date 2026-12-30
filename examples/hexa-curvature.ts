import {
  createSparseStructure,
  solveSparseStatic,
  hexaFaceForces,
  hexaPoint,
  hexaCurvature,
  hexaStressAt,
} from '@danielsimonjr/physjs';

// Pure end moment on a one-metre cantilever of width 0.2 m and depth 0.1 m.
// Opposite tractions above and below the neutral axis produce no net force.
const young = 2700;
const target = 0.01; // curvature in 1/m
const nodes = [
  [0, -0.1, -0.05],
  [1, -0.1, -0.05],
  [1, 0.1, -0.05],
  [0, 0.1, -0.05],
  [0, -0.1, 0.05],
  [1, -0.1, 0.05],
  [1, 0.1, 0.05],
  [0, 0.1, 0.05],
].map((position) => ({ position, fixed: Array<boolean>(3).fill(position[0] === 0) }));

for (const curvature of [false, true]) {
  const beam = createSparseStructure({
    nodes,
    elements: [
      {
        type: 'hexa',
        nodes: [0, 1, 2, 3, 4, 5, 6, 7],
        young,
        poisson: 0,
        density: 2.7,
        curvature,
      },
    ],
  });
  // In this one-cell model the local and global DOF orders coincide.
  beam.load.set(hexaFaceForces(beam, 0, 1, (x) => [-young * target * x[2]!, 0, 0]));
  solveSparseStatic(beam, { absoluteTolerance: 1e-13, relativeTolerance: 1e-12 });
  const tip = hexaPoint(beam, 0, [1, 0, 0]);
  const mid = hexaPoint(beam, 0, [0, 0, 0]);
  const stress = hexaStressAt(beam, 0, [0, 0, 1]);
  console.log({
    curvature,
    bendPerMetre: curvature ? hexaCurvature(beam, 0).rr.value[2] : undefined,
    centerMm: 1000 * mid.displacement[2]!,
    tipMm: 1000 * tip.displacement[2]!,
    topStressPa: stress.stress[0]![0],
  });
}
