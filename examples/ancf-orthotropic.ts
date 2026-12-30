import {
  createSparseAncfBeam,
  solveSparseAncfBeam,
  ancfBeamPoint,
  type AncfBeamOrthotropy,
} from '@danielsimonjr/physjs';

// Rotate the stiffest material axis in the beam plane. Axial tension
// on the centerline induces opposite lateral motions for ±30 degrees.
const orthotropic: AncfBeamOrthotropy = {
  young1: 7.4e6,
  young2: 0.9e6,
  young3: 0.86e6,
  poisson12: 0.28,
  poisson13: 0.24,
  poisson23: 0.19,
  shear12: 430000,
  shear13: 415000,
  shear23: 290000,
};
const n = 4;
for (const degrees of [-30, 0, 30]) {
  const half = (degrees * Math.PI) / 360;
  const beam = createSparseAncfBeam({
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      width: 0.1,
      height: 0.08,
      density: 500,
      orthotropic,
      materialRotation: [Math.cos(half), 0, 0, Math.sin(half)],
      shearFactorY: 0.76,
      shearFactorZ: 0.83,
    })),
  });
  for (const force of [15, -7.5]) {
    beam.load[n * 12] = force;
    solveSparseAncfBeam(beam, { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 0 });
    const p = ancfBeamPoint(beam, n - 1, 0.62, -0.5, 0.7);
    console.log({
      degrees,
      force,
      tipYmm: 1e3 * beam.displacement[n * 12 + 1]!,
      materialStress12Pa: p.stress[0]![1],
      worldStressXyPa: p.cauchy[0]![1],
    });
  }
}
