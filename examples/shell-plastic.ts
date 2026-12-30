// Run bun examples/shell-plastic.ts after bun run build.
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseSpatialShell,
  sparseSpatialShellResponse,
} from '@danielsimonjr/physjs';

const shell = loadContinuum(
  readFileSync(new URL('./shell-plastic.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (shell.type !== 'sparse-spatial-shell') throw new Error('Expected sparse spatial shell');
for (const phase of ['bend', 'release']) {
  if (phase === 'release') shell.load.fill(0);
  const report = solveSparseSpatialShell(shell, { steps: 8 });
  const state = sparseSpatialShellResponse(shell);
  const root = state.elements[0]!;
  const outer = root.layers[1]!.points!.at(-1)!;
  console.log({
    phase,
    residual: report.residual,
    tipZ: shell.displacement.at(-1),
    curvature: root.curvature,
    upperSurfaceStress: outer.stress,
    upperSurfacePlasticStrain: outer.plasticStrain,
    plasticDissipation: state.plasticDissipation,
    storedEnergy: state.elastic + state.hardening,
  });
}
