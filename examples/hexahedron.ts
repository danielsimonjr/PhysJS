import {
  createSparseFinitePlastic,
  hexaFaceForces,
  hexaPoint,
  hexaVolume,
  solveSparseFinitePlastic,
  sparseFinitePlasticResponse,
} from '@danielsimonjr/physjs';

// Two trilinear bricks share the middle face of a one-metre block.
// Fix the base and drag the top face sideways, then release it.
const levels = [0, 0.5, 1];
const block = createSparseFinitePlastic({
  nodes: levels.flatMap((z) =>
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].map(([x, y]) => ({
      position: [x!, y!, z],
      fixed: [z === 0, z === 0, z === 0],
    }))
  ),
  elements: [0, 1].map((i) => ({
    type: 'hexa',
    nodes: Array.from({ length: 8 }, (_, k) => k + 4 * i),
    young: 1000,
    poisson: 0.25,
    density: 1,
    yieldStress: 15,
    hardening: 120,
  })),
});

for (const shear of [14, 0]) {
  const force = hexaFaceForces(block, 1, 5, [shear, 0, 0]);
  block.load.set(force, 12);
  const solve = solveSparseFinitePlastic(block, { steps: 6 });
  const top = hexaPoint(block, 1, [0, 0, 1]);
  const r = sparseFinitePlasticResponse(block);
  const sites = block.history.flatMap((h) => h.points!.map((p) => p.equivalentPlasticStrain));
  console.log({
    shearPa: shear,
    topDisplacementMm: 1000 * top.displacement[0]!,
    peakPlasticStrain: Math.max(...sites),
    volumeM3: hexaVolume(block, 0) + hexaVolume(block, 1),
    dissipatedJ: r.dissipated,
    residualN: solve.residual,
  });
}
