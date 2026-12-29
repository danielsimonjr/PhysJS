// Run with bun examples/spatial-shell.ts after bun run build.
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialShell,
  spatialShellPressure,
  spatialShellResponse,
  spatialShellRotation,
  stepSpatialShell,
} from '@danielsimonjr/physjs';

const shell = loadContinuum(
  readFileSync(new URL('./spatial-shell.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (shell.type !== 'spatial-shell') throw new Error('Expected spatial-shell');
const tip = shell.rest.length / 3 - 1;
const statics = solveSpatialShell(shell, { steps: 4 });
const root = spatialShellResponse(shell).elements[0]!;
const pressure = spatialShellPressure(shell);
const total = [0, 0, 0];
for (let i = 0; i < pressure.length; i += 6)
  for (let k = 0; k < 3; k++) total[k]! += pressure[i + k]!;
console.log({
  residual: statics.residual,
  pressureForce: total,
  tipDisplacement: Array.from(shell.displacement.slice(-3)),
  tipRotation: spatialShellRotation(shell, tip),
  rootCurvature: root.curvature,
  topPlyStress: root.layers.at(-1)!.top.stress,
});

// Vent the applied pressure. Track the rebound with implicit time steps.
shell.pressure.fill(0);
for (let i = 0; i < 10; i++) {
  stepSpatialShell(shell, 0.001, { steps: 2 });
  console.log('Time (s) and tip Z (m)', shell.time, shell.displacement.at(-1));
}
