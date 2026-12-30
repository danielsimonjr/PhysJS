// Run after bun run build with bun examples/soft-deformable.ts.
import assert from 'node:assert/strict';
import {
  addSoftBody,
  createWorld,
  getLinearVelocity,
  getPosition,
  setLinearVelocity,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

// Two parallel triangles, each with three 1 kg particles. The smaller one
// strikes the interior of the larger one, far from all its vertices.
const lower = [
  [-2, 0, -1],
  [0, 0, 2],
  [2, 0, -1],
];
const upper = [
  [-0.5, 0.5, -0.25],
  [0, 0.5, 0.5],
  [0.5, 0.5, -0.25],
];

for (const selfContacts of [false, true]) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  // Compare two bodies with two disconnected pieces of one lattice.
  const a = addSoftBody(world, {
    positions: selfContacts ? [...lower, ...upper] : lower,
    surface: selfContacts
      ? [
          [0, 1, 2],
          [5, 4, 3],
        ]
      : [[0, 1, 2]],
    selfContacts,
    particleRadius: 0,
  });
  const b = selfContacts
    ? a
    : addSoftBody(world, {
        positions: upper,
        surface: [[2, 1, 0]],
        particleRadius: 0,
      });
  const moving = b.particles.slice(-3);
  for (const h of moving) setLinearVelocity(world, h, [0, -2, 0]);

  let impulse = 0;
  for (let frame = 1; frame <= 120; frame++) {
    const report = stepSoftBodies(world, a === b ? [a] : [a, b], 1 / 240, {
      iterations: 20,
      surfaceContacts: { deformable: true, radius: 0.05, friction: 0 },
    });
    for (const hit of report.deformableContacts!) {
      // The lower triangle receives -hit.impulse, shared by hit.a.weights.
      impulse += hit.impulse[1]!;
    }
  }

  const heights = [a.particles.slice(0, 3), moving].map(
    (handles) => handles.reduce((y, h) => y + getPosition(world, h)[1]!, 0) / 3
  );
  console.log(selfContacts ? 'Self contact' : 'Two bodies', { heights, impulse });
  assert.ok(Math.abs(impulse - 3) < 1e-8);
  assert.ok(Math.abs(heights[1]! - heights[0]! - 0.1) < 1e-8);
  for (const h of [...a.particles.slice(0, 3), ...moving])
    assert.ok(Math.abs(getLinearVelocity(world, h)[1]! + 1) < 1e-8);
}
