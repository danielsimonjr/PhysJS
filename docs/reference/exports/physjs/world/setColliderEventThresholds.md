[PhysJS Reference](../../index.md) / [World](index.md) / setColliderEventThresholds

# setColliderEventThresholds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L133)

**Usage**

```ts
setColliderEventThresholds(world, handle, settings)
```

`setColliderEventThresholds(world, handle, settings)` replaces the `hitSpeedThreshold` (m/s) and the `contactForceThreshold` (N) of a collider. A contact above a threshold queues a `hit` or a `contactForce` event.

## Import

```ts
import { setColliderEventThresholds } from '@danielsimonjr/physjs';
```

## Details

- The call replaces both values. A field that you omit is removed.
- A `hit` event needs an approach speed greater than the lower threshold of the two colliders. A collider without its own `hitSpeedThreshold` uses the `solver.hitSpeedThreshold` option of the world, when it is set. The speed is measured before the velocity solve.
- A `contactForce` event needs a total normal force greater than the lower threshold of the two colliders. The force is the total normal impulse divided by `dt`.
- When a collider has no threshold and the world has no default for it, the collider requests no event. When this is true for both colliders, there is no event of that kind. The world has a default only for hits. The `CONTACT_FORCE_EVENTS` flag is the exception, as follows.
- When `activeEvents` is set on the collider, the force threshold counts only with the `CONTACT_FORCE_EVENTS` flag. With the flag and without a threshold, the threshold is 0 N. The hit threshold does not depend on the flags.
- The function does not wake a body and does not change the flags.
- A threshold must be finite and not negative, or the call throws a `RangeError`. An unknown field throws a `TypeError`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setColliderEventThresholds(world: World, handle: ColliderHandle, settings: ContactEventThresholds): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, drainEvents, getCollider, setColliderEventThresholds, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball hits a wall at 5 m/s. With a threshold of 1 m/s there is 1 `hit` event.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, ballShape, { hitSpeedThreshold: 1 });
for (let i = 0; i < 5; i++) step(world, 1 / 60);
const hits = drainEvents(world).filter((e) => e.type === 'hit');
assert.equal(hits.length, 1);
assert.ok(Math.abs(hits[0].approachSpeed - 5) < 1e-9);
console.log(hits.length, hits[0].approachSpeed.toFixed(6));
```
**Out[1]=**
```text
1 5.000000
```

### Scope

With a threshold of 10 m/s the same impact gives 0 events.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, ballShape, { hitSpeedThreshold: 10 });
for (let i = 0; i < 5; i++) step(world, 1 / 60);
const count = drainEvents(world).filter((e) => e.type === 'hit').length;
assert.equal(count, 0);
console.log(count);
```
**Out[2]=**
```text
0
```

### Properties and Relations

The force is the normal impulse divided by the time step. The sum of force times `dt` is the lost momentum of the ball: (pi / 4) * 5 = 3.926991 N s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, ballShape, { contactForceThreshold: 0 });
const dt = 1 / 60;
let impulse = 0;
for (let i = 0; i < 10; i++) {
  step(world, dt);
  for (const e of drainEvents(world)) if (e.type === 'contactForce') impulse += e.totalForceMagnitude * dt;
}
assert.ok(Math.abs(impulse - (Math.PI / 4) * 5) < 1e-6);
console.log(impulse.toFixed(6));
```
**Out[3]=**
```text
3.926991
```

### Possible Issues

The call replaces both values. The second call removes the hit threshold of 1 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, ballShape, { hitSpeedThreshold: 1 });
setColliderEventThresholds(world, ballShape, { contactForceThreshold: 2 });
const { hitSpeedThreshold, contactForceThreshold } = getCollider(world, ballShape);
assert.equal(hitSpeedThreshold, undefined);
assert.equal(contactForceThreshold, 2);
console.log(hitSpeedThreshold === undefined, contactForceThreshold);
```
**Out[4]=**
```text
true 2
```

A high threshold on one collider does not stop the event when the world has a default. The ball has a threshold of 10 m/s, but the wall uses the default of 1 m/s, so the impact at 5 m/s gives 1 `hit` event.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { hitSpeedThreshold: 1 } });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEventThresholds(world, ballShape, { hitSpeedThreshold: 10 });
for (let i = 0; i < 5; i++) step(world, 1 / 60);
const hits = drainEvents(world).filter((e) => e.type === 'hit');
assert.equal(getCollider(world, wallShape).hitSpeedThreshold, undefined);
assert.equal(hits.length, 1);
assert.ok(Math.abs(hits[0].approachSpeed - 5) < 1e-9);
console.log(hits.length);
```
**Out[5]=**
```text
1
```

A collider handle carries no world identity. A handle from world `a` sets the threshold of 3 m/s on the unrelated collider of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderEventThresholds(b, ca, { hitSpeedThreshold: 3 });
const threshold = getCollider(b, cb).hitSpeedThreshold;
assert.equal(threshold, 3);
assert.equal(getCollider(a, ca).hitSpeedThreshold, undefined);
console.log(threshold);
```
**Out[6]=**
```text
3
```

## See Also

See [`drainEvents`](drainEvents.md) to read the events, [`setActiveEvents`](setActiveEvents.md) for the event flags, and [`addCollider`](addCollider.md) to set the thresholds at creation.

[`drainEvents`](drainEvents.md) · [`setActiveEvents`](setActiveEvents.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L133`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L133)

<!-- END GENERATED -->
