import {
  createSparseAncfBeam,
  solveSparseAncfBeam,
  sparseAncfBeamModes,
  ancfBeamPoint,
  type AncfQuadraticBeamOptions,
} from '@danielsimonjr/physjs';

// Check mesh convergence with a 1 m cantilever. A small force keeps
// material strains and rotations in the linear benchmark regime.
const young = 1e6,
  density = 500,
  width = 0.1,
  height = 0.08,
  shearFactorY = 0.84;
const area = width * height,
  inertia = (area * width ** 2) / 12;
const shear = young / 2,
  force = 1e-4;
const compliance = 1 / (3 * young * inertia) + 1 / (shearFactorY * shear * area);
const longitudinalHz = Math.sqrt(young / density) / 4;

function beam(n: number, free: readonly number[]): AncfQuadraticBeamOptions {
  return {
    interpolation: 'quadratic',
    nodes: Array.from({ length: 2 * n + 1 }, (_, i) => ({
      position: [i / (2 * n), 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array.from({ length: 9 }, (_, j) => i === 0 || !free.includes(j)),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      // Both endpoints precede the center node.
      nodes: [2 * i, 2 * i + 2, 2 * i + 1],
      width,
      height,
      young,
      poisson: 0,
      density,
      shearFactorY,
    })),
  };
}
for (const n of [1, 2, 4, 8, 16]) {
  // Release centerline Y and the X component of its Y director.
  const bending = createSparseAncfBeam(beam(n, [1, 3]));
  bending.load[2 * n * bending.dofsPerNode + 1] = force;
  solveSparseAncfBeam(bending, { absoluteTolerance: 1e-12, relativeTolerance: 0 });
  const tipY = ancfBeamPoint(bending, n - 1, 1).position[1]!;
  // Isolate the first longitudinal mode on the same mesh.
  const axial = createSparseAncfBeam(beam(n, [0]));
  const hz = sparseAncfBeamModes(axial, 1).modes[0]!.frequency;
  console.log({
    elements: n,
    tipMicrometers: tipY * 1e6,
    complianceErrorPercent: 100 * Math.abs(tipY / (force * compliance) - 1),
    hz,
    frequencyErrorPercent: 100 * Math.abs(hz / longitudinalHz - 1),
  });
}
