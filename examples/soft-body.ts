// Run with bun examples/soft-body.ts after bun run build.
import assert from 'node:assert/strict';
import {
  addBody,
  addCollider,
  addSoftBody,
  attachSoftParticle,
  createWorld,
  cutSoftBody,
  getPosition,
  softCloth,
  softPieces,
  softRope,
  softState,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, 1.75, 0] });
addCollider(world, ball, {
  shape: { type: 'sphere', radius: 0.2 },
  density: 1,
  contributesMass: false,
});
const rope = addSoftBody(world, {
  ...softRope([0, 4, 0], [0, 2, 0], 9),
  pinned: [0],
  particleMass: 0.1,
  particleRadius: 0.04,
  material: { edgeHertz: 60, bendHertz: 12, tensionOnly: true },
});
attachSoftParticle(rope, 8, ball);

// A net beneath the payload. The particle at the center has index 12.
const net = addSoftBody(world, {
  ...softCloth([-0.5, 0.85, -0.5], [0.25, 0, 0], [0, 0, 0.25], 5, 5),
  pinned: [0, 4, 20, 24],
  particleMass: 0.08,
  linearDamping: 2,
});

let netImpulse = 0;
for (let frame = 0; frame < 240; frame++) {
  if (frame === 60) {
    const cut = cutSoftBody(rope, [
      [-1, 3.1, -1],
      [1, 3.1, -1],
      [0, 3.1, 1],
    ]);
    assert.equal(softPieces(rope).length, 2);
    console.log('Cut spring indices', cut.edges);
  }
  stepSoftBodies(world, [rope, net], 1 / 120, {
    iterations: 12,
    hooks: {
      postSolve({ contact: { bodyA, bodyB }, normalImpulse }) {
        if (
          (bodyA === ball && net.particles.includes(bodyB)) ||
          (bodyB === ball && net.particles.includes(bodyA))
        )
          netImpulse += normalImpulse;
      },
    },
  });
  if ((frame + 1) % 30 === 0)
    console.log({
      seconds: world.time.toFixed(2),
      payloadY: getPosition(world, ball)[1]!.toFixed(3),
      netY: softState(net).positions[12]![1]!.toFixed(3),
    });
}
assert.ok(netImpulse > 0);
assert.ok(getPosition(world, ball)[1]! > 0);
console.log('Accumulated ball-to-net normal impulse in N s', netImpulse.toFixed(3));
