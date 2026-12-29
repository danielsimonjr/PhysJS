// Run after bun run build with bun examples/soft-cluster.ts.
import assert from 'node:assert/strict';
import {
  addBody,
  addCollider,
  addSoftBody,
  addSoftCluster,
  addSoftClusterMesh,
  createWorld,
  getLinearVelocity,
  softClusterReaction,
  softClusterState,
  stepSoftBodies,
  updateSoftSkin,
} from '@danielsimonjr/physjs';

// Select a tetrahedron in a five-particle body. A smaller embedded
// triangle catches a ball at the mass center of the selected particles.
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const s = addSoftBody(world, {
  positions: [
    [-2, -1, -1],
    [0, -1, 2],
    [2, -1, -1],
    [0, 3, 0],
    [10, 10, 0],
  ],
  cells: [[0, 1, 2, 3]],
  particleRadius: 0,
});
const group = addSoftCluster(s, [0, 1, 2, 3]);
const patch = addSoftClusterMesh(
  group,
  {
    mode: 'cells',
    vertices: [-0.5, 0, -0.25, 0, 0, 0.5, 0.5, 0, -0.25],
    indices: [0, 1, 2],
  },
  { friction: 0 }
);
const ball = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [0, 0.25, 0],
  linearVelocity: [0, -5, 0],
});
addCollider(world, ball, {
  shape: { type: 'sphere', radius: 0.25 },
  density: 1,
  contributesMass: false,
  friction: 0,
});
const report = stepSoftBodies(world, [s], 1 / 240, { surfaceContacts: { clusters: [group] } });
const reaction = softClusterReaction(report, 0, [1, 0, 0]);
const { velocity } = softClusterState(group);
console.log('Reaction about (1, 0, 0)', reaction);
console.log('Mean cluster velocity', velocity);
console.log('Deformed patch vertices', updateSoftSkin(patch.skin).positions);
assert.ok(Math.abs(reaction.impulse[1]! + 4) < 1e-9);
assert.ok(Math.abs(reaction.angularImpulse[2]! - 4) < 1e-9);
assert.ok(Math.abs(getLinearVelocity(world, ball)[1]! + 1) < 1e-9);
assert.equal(getLinearVelocity(world, s.particles[4]!)[1], 0);
