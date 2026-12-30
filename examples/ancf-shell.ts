import {
  createSparseAncfShell,
  ancfShellPointLoad,
  ancfShellLayerPoint,
  solveSparseAncfShell,
  stepSparseAncfShell,
} from '@danielsimonjr/physjs';

// A clamped, initially curved two-ply strip. Shared nodal gradients are
// derivatives with respect to the same material coordinates for both panels.
const shell = createSparseAncfShell({
  nodes: Array.from({ length: 6 }, (_, i) => {
    const a = (0.65 * Math.floor(i / 2)) / 2;
    return {
      position: [Math.sin(a) / 0.65, (i % 2) * 0.42, (1 - Math.cos(a)) / 0.65],
      gradientX: [Math.cos(a), 0, Math.sin(a)],
      gradientY: [0, 1, 0],
      gradientZ: [-Math.sin(a), 0, Math.cos(a)],
      fixed: Array<boolean>(12).fill(i < 2),
    };
  }),
  elements: [0, 2].map((i) => ({
    nodes: [i, i + 2, i + 3, i + 1],
    lengthX: 0.5,
    lengthY: 0.42,
    midsurfaceOffset: 0.009,
    layers: [
      {
        thickness: 0.018,
        density: 1550,
        angle: -0.27,
        alphaDamp: 0.004,
        orthotropic: {
          young1: 4.6e6,
          young2: 2.2e6,
          young3: 1.8e6,
          poisson12: 0.21,
          poisson13: 0.18,
          poisson23: 0.27,
          shear12: 0.94e6,
          shear13: 0.72e6,
          shear23: 0.64e6,
        },
      },
      { thickness: 0.042, density: 1200, young: 2.1e6, poisson: 0.26, alphaDamp: 0.004 },
    ],
  })),
});
// Load the top face at the middle of the free end. Include gradient forces.
shell.load.set(ancfShellPointLoad(shell, 1, 1, 0, 1, [0.25, 0, 0.9]));
solveSparseAncfShell(shell, { steps: 3 });
const lower = ancfShellLayerPoint(shell, 0, 0, 0, 0, 1);
const upper = ancfShellLayerPoint(shell, 0, 1, 0, 0, -1);
console.log({
  massKg: shell.totalMass,
  tipRiseMm: 1e3 * shell.displacement[50]!,
  interfacePa: [lower.cauchyVonMises, upper.cauchyVonMises],
  supportForceZN: shell.reaction[2]! + shell.reaction[14]!,
});
shell.load.fill(0);
for (let i = 0; i < 4; i++) stepSparseAncfShell(shell, 0.006);
console.log({ time: shell.time, tipRiseMm: 1e3 * shell.displacement[50]! });
