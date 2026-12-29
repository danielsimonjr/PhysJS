// Run after bun run build with bun examples/soft-surface.ts.
import assert from 'node:assert/strict';
import {
  addBody,
  addCollider,
  addSoftBody,
  createWorld,
  getPosition,
  stepSoftBodies,
  tearSoftEdges,
} from '@danielsimonjr/physjs';

// Only the three corners are pinned. A small sphere travels four metres
// per step through the middle of a triangle with no particle colliders.
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const sheet = addSoftBody(world, {
  positions: [
    [-2, 0, -1],
    [2, 0, -1],
    [0, 0, 2],
  ],
  surface: [[0, 1, 2]],
  pinned: [0, 1, 2],
  particleRadius: 0,
});
const ball = addBody(world, {
  type: 'dynamic',
  position: [0, 2, 0],
  linearVelocity: [0, -120, 0],
  mass: 1,
});
addCollider(world, ball, {
  density: 1,
  contributesMass: false,
  shape: { type: 'sphere', radius: 0.25 },
});
const advance = () => stepSoftBodies(world, [sheet], 1 / 30, { surfaceContacts: true });
const contact = advance().surfaceContacts![0]!;
assert.ok(Math.abs(contact.normalImpulse - 67.5) < 1e-8);
assert.ok(Math.abs(getPosition(world, ball)[1]! - 0.25) < 1e-8);
console.log('Predicted impact fraction', contact.fraction);
console.log('Impulse on sphere in N s', contact.impulse);
console.log(
  'Normal reaction per pin in N s',
  contact.weights.map((w) => -w * contact.normalImpulse)
);

// Remove a structural edge and its incident triangle, then let the ball through.
tearSoftEdges(sheet, [0]);
assert.equal(advance().surfaceContacts!.length, 0);
assert.ok(getPosition(world, ball)[1]! < 0);
console.log('Height after opening the sheet in metres', getPosition(world, ball)[1]);
