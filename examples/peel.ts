// Run with bun examples/peel.ts after bun run build.
import { readFileSync } from 'node:fs';
import { loadContinuum, solveSpatialShell, spatialShellResponse } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync(new URL('./peel.yaml', import.meta.url), 'utf8'), 'yaml');
if (s.type !== 'spatial-shell') throw new Error('Expected a spatial shell');

const grip = [10, 11];
console.log('Lift (mm), grip force (N), fracture work (J), mean damage per interface');
for (let i = 1; i <= 8; i++) {
  for (const node of grip) s.prescribed[6 * node + 2] = 0.02 * i;
  solveSpatialShell(s, { steps: 4, maxIterations: 60 });
  const response = spatialShellResponse(s);
  const force = grip.reduce((sum, node) => sum + s.reaction[6 * node + 2]!, 0);
  const damage = response.interfaces.map(({ points }) =>
    (points.reduce((sum, p) => sum + p.damage, 0) / points.length).toFixed(4)
  );
  console.log(i * 20, force.toFixed(4), response.dissipated.toFixed(5), ...damage);
}
