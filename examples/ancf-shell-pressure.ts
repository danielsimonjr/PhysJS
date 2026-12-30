import {
  createSparseAncfShell,
  sparseAncfShellLoadResponse,
  ancfShellResultant,
  solveSparseAncfShell,
  stepSparseAncfShell,
} from '@danielsimonjr/physjs';

// One clamped panel. All corners share a material chart and the three
// reference gradients are unit world vectors. Positive pressure acts up.
const shell = createSparseAncfShell({
  nodes: (
    [
      [0, 0],
      [1, 0],
      [1, 0.42],
      [0, 0.42],
    ] as const
  ).map(([x, y]) => ({
    position: [x, y, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array<boolean>(12).fill(x === 0),
  })),
  elements: [
    {
      nodes: [0, 1, 2, 3],
      lengthX: 1,
      lengthY: 0.42,
      layers: [{ density: 1200, thickness: 0.06, young: 2.1e6, poisson: 0.26, alphaDamp: 0.003 }],
      followerPressure: 6,
    },
  ],
  surfaceLoads: [
    {
      element: 0,
      zeta: 1,
      pressure: [0, 4, 8, 0],
      traction: [0.4, 0, 0],
      couple: [0, -0.08, 0],
    },
  ],
});
solveSparseAncfShell(shell, { steps: 4 });
const distributed = sparseAncfShellLoadResponse(shell);
console.log({
  riseMm: 1e3 * shell.displacement[26]!,
  applied: ancfShellResultant(shell, distributed.force),
  supports: ancfShellResultant(shell),
});
// Remove the center pressure and reverse the outer-face load.
shell.followerPressure[0] = 0;
shell.surfaceScale[0] = -0.5;
for (let i = 0; i < 6; i++) stepSparseAncfShell(shell, 0.006);
console.log({ time: shell.time, riseMm: 1e3 * shell.displacement[26]! });
