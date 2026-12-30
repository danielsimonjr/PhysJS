// Run bun run build, then bun examples/shell-capsule.ts 4.
// The rate divides a 0.5 ms step. Try 16 to resolve the small rebound.
import { readFileSync } from 'node:fs';
import { loadContinuum, stepSpatialShell } from '@danielsimonjr/physjs';
const rate = Number(process.argv[2] ?? 4);
if (![1, 2, 4, 8, 16].includes(rate)) throw new RangeError('Choose a rate of 1, 2, 4, 8 or 16');
const shell = loadContinuum(
  readFileSync(new URL('shell-capsule.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (shell.type !== 'spatial-shell') throw new Error('Expected a spatial shell');
const { node } = shell.sphereContact!.spheres[0]!;
shell.velocity[6 * node + 2] = -1;
const position = (i: number) =>
  [0, 1, 2].map((k) => shell.rest[3 * i + k]! + shell.displacement[3 * i + k]!);
for (let step = 1; step <= 60 * rate; step++) {
  stepSpatialShell(shell, 0.0005 / rate);
  if (step % rate || (step > 3 * rate && step % (5 * rate))) continue;
  const point = shell.lastSphereContact!.points[0];
  console.log(
    JSON.stringify({
      rate,
      step,
      time: shell.time,
      position: position(node),
      velocity: Array.from(shell.velocity.subarray(6 * node, 6 * node + 3)),
      spin: Array.from(shell.velocity.subarray(6 * node + 3, 6 * node + 6)),
      force: point?.force ?? [0, 0, 0],
      feature: point?.spine?.feature ?? 'clear',
      corners: [...position(1), ...position(2)],
    })
  );
}
