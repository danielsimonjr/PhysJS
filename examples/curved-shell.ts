import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialShell,
  spatialShellResponse,
  stepSpatialShell,
} from '@danielsimonjr/physjs';

const text = readFileSync(new URL('curved-shell.yaml', import.meta.url), 'utf8');
const panel = loadContinuum(text, 'yaml');
if (panel.type !== 'spatial-shell') throw new Error('Expected a spatial shell');
const initial = spatialShellResponse(panel);
console.log('Unloaded internal force and moment norm', Math.hypot(...initial.internal));
const report = solveSpatialShell(panel, { steps: 4 });
console.log('Equilibrium residual', report.residual);
console.log('Corner displacement (m)', panel.displacement.slice(6, 9));
console.log(
  'Panel center curvature change (1/m)',
  spatialShellResponse(panel).elements[0]!.curvature
);
panel.pressure.fill(0);
stepSpatialShell(panel, 0.01, { steps: 10 });
console.log('Released corner displacement at 10 ms (m)', panel.displacement.slice(6, 9));
