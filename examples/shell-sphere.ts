// Run bun run build, then bun examples/shell-sphere.ts.
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  getPosition,
  getLinearVelocity,
  loadContinuum,
  createShellCoupling,
  stepCoupledShell,
} from '@danielsimonjr/physjs';

const shell = loadContinuum(
  readFileSync(new URL('shell-sphere.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (shell.type !== 'sparse-spatial-shell') throw new Error('Expected a sparse shell');
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const probe = shell.sphereContact!.spheres[0]!;
const mass = 0.25,
  inertia = 0.4 * mass * probe.radius ** 2;
const body = addBody(world, {
  type: 'dynamic',
  mass,
  inertia: [inertia, inertia, inertia],
  position: Array.from(shell.rest.slice(3 * probe.node, 3 * probe.node + 3)),
  linearVelocity: [0, 0, -1],
});
const coupling = createShellCoupling(world, shell, [{ node: probe.node, body }]);
for (let frame = 1; frame <= 60; frame++) {
  // This advances both systems, including any other rigid-body contacts.
  const report = stepCoupledShell(coupling, 0.0005);
  if (frame % 10 === 0)
    console.log({
      time: world.time,
      height: getPosition(world, body)[2],
      speed: getLinearVelocity(world, body)[2],
      normalLoad: report.loads[0]!.force[2],
      tip: shell.displacement[5],
      iterations: report.iterations,
    });
}
