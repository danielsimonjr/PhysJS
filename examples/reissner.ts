// After bun run build, run bun examples/reissner.ts.
import {
  createSparseSpatialShell,
  solveSparseSpatialShell,
  sparseSpatialShellResponse,
  spatialShellRotation,
  type SpatialShellLayer,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

// The same two plies and clamp as shell-plastic.yaml, under a world end couple.
const layers: SpatialShellLayer[] = [
  {
    thickness: 0.05,
    density: 1,
    young1: 60000,
    young2: 60000,
    poisson12: 0.2,
    shear12: 25000,
    shear13: 25000,
    shear23: 25000,
  },
  {
    thickness: 0.05,
    density: 1,
    young1: 62000,
    young2: 45000,
    poisson12: 0.2,
    shear12: 22000,
    shear13: 22000,
    shear23: 18000,
    angle: 0.3,
    plasticity: {
      yieldStress: 1000,
      hardening: 12000,
      points: 17,
      hill: { f: 0.7, g: 0.5, h: 0.5, n: 1.7 },
    },
  },
];
const options: SpatialShellOptions = {
  nodes: Array.from({ length: 8 }, (_, i) => ({
    position: [Math.floor(i / 2) * 0.2, i % 2 ? 0.1 : -0.1, 0],
    fixed: new Array<boolean>(6).fill(i < 2),
    load: [0, 0, 0, 0, i >= 6 ? 0.3 : 0, 0],
  })),
  elements: [0, 2, 4].map((a) => ({
    nodes: [a, a + 2, a + 3, a + 1],
    formulation: 'reissner' as const,
    layers,
  })),
};

const shell = createSparseSpatialShell(options);
for (const phase of ['load', 'release']) {
  if (phase === 'release') shell.load.fill(0);
  const { residual } = solveSparseSpatialShell(shell, { steps: 8 });
  const state = sparseSpatialShellResponse(shell);
  const root = state.elements[0]!;
  console.log({
    phase,
    residual,
    tipZ: shell.displacement.at(-1),
    tipRotation: spatialShellRotation(shell, 7),
    reactionMomentY: shell.reaction[4]! + shell.reaction[10]!,
    rootMomentU: root.reissner!.momentU,
    irreversibleEnergy: state.plasticDissipation,
  });
}
