// Run bun run build, then bun examples/soft-cluster-joint.ts.
import assert from 'node:assert/strict';
import {
  addBody,
  addSoftBody,
  addSoftCluster,
  addSoftClusterJoint,
  createWorld,
  getLinearVelocity,
  softClusterFrame,
  stepSoftBodies,
} from '@danielsimonjr/physjs';

// A moving payload pulls downward at a pivot offset 1 m from the cluster's
// center. The selected particles translate and rotate. The last stays free.
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const lattice = addSoftBody(world, {
  positions: [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1],
    [10, 10, 0],
  ],
  particleMass: 1,
});
const cluster = addSoftCluster(lattice, [0, 1, 2, 3, 4, 5]);
const payload = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [1, 0, 0],
  linearVelocity: [0, -7, 0],
});
const pivot = addSoftClusterJoint(cluster, payload, { type: 'spherical', anchorA: [1, 0, 0] });
const dt = 1 / 120;
const report = stepSoftBodies(world, [lattice], dt, { iterations: 1, clusterJoints: [pivot] });
const reaction = report.clusterJoints![0]!;
const frame = softClusterFrame(cluster);
const vy = getLinearVelocity(world, payload)[1]!;
console.log('Payload velocity along Y (m/s)', vy);
console.log('Cluster angular impulse (N m s)', reaction.a.angularImpulse);
console.log('Member impulses (N s)', reaction.a.particleImpulses);
console.log('Cluster rotation after one step', frame.rotation);
assert.ok(Math.abs(vy + 35 / 17) < 1e-9);
assert.ok(Math.abs(cluster.mass * frame.velocity[1]! + vy + 7) < 1e-9);
assert.ok(Math.abs(reaction.a.angularImpulse[2]! + reaction.b.impulse[1]!) < 1e-9);
assert.equal(getLinearVelocity(world, lattice.particles[6]!)[1], 0);
