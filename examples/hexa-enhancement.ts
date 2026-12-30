import {
  createSparseStructure,
  hexaFaceForces,
  hexaPoint,
  hexaStressAt,
  solveSparseStatic,
} from '@danielsimonjr/physjs';

// Plane strain in the XZ plane. At the free end, a linear traction applies
// pure bending to a nearly incompressible, one-metre cantilever.
const young = 2700000,
  poisson = 0.4999;
const curvature = 0.01; // 1/m
const modulus = young / (1 - poisson ** 2);
const nodes = [
  [0, -0.1, -0.05],
  [1, -0.1, -0.05],
  [1, 0.1, -0.05],
  [0, 0.1, -0.05],
  [0, -0.1, 0.05],
  [1, -0.1, 0.05],
  [1, 0.1, 0.05],
  [0, 0.1, 0.05],
].map((position) => ({ position, fixed: [!position[0], true, !position[0]] }));

for (const enhancedStrain of [undefined, 'eas9'] as const) {
  const beam = createSparseStructure({
    nodes,
    elements: [
      {
        type: 'hexa',
        nodes: [0, 1, 2, 3, 4, 5, 6, 7],
        young,
        poisson,
        density: 2700,
        ...(enhancedStrain && { enhancedStrain }),
      },
    ],
  });
  // In this one-element mesh the local force entries already have global order.
  beam.load.set(hexaFaceForces(beam, 0, 1, (x) => [-modulus * curvature * x[2]!, 0, 0]));
  solveSparseStatic(beam, {
    relativeTolerance: 1e-10,
    absoluteTolerance: 1e-8,
    maxIterations: 2000,
  });
  const tip = hexaPoint(beam, 0, [1, 1, 1]);
  const top = hexaStressAt(beam, 0, [0, 0, 1]);
  console.log({
    formulation: enhancedStrain ?? 'ordinary',
    cornerMm: 1000 * tip.displacement[2]!,
    exactMm: (1000 * curvature) / 2,
    topStressPa: top.stress[0]![0],
    enhancedThicknessStrain: top.enhancement?.addition[2]![2],
  });
}
