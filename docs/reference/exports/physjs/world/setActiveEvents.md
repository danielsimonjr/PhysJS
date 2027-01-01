[PhysJS Reference](../../index.md) / [World](index.md) / setActiveEvents

# setActiveEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1035`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1035)

**Usage**

```ts
setActiveEvents(world, handle, mask)
```

`setActiveEvents(world, handle, mask)` sets the event subscriptions of a collider. `mask` is a bitwise OR of `ActiveEvents` values, or `undefined` to restore the default.

## Import

```ts
import { setActiveEvents } from '@danielsimonjr/physjs';
```

## Details

- By default, when no collider of a pair has a mask, each pair queues `contactBegin`, `contactEnd`, `sensorBegin` and `sensorEnd` events.
- When one collider has a mask, the pair queues these events only when one of the two masks has `COLLISION_EVENTS` (1). There is one exception: when a collider of a pair with a begin event is removed or disabled, the end event is always queued.
- `CONTACT_FORCE_EVENTS` (2) queues a `contactForce` event for a total normal force above the threshold. The threshold is 0 N when it is not set. A mask without this flag removes the threshold of this collider. The other collider of the pair can still request the event.
- The mask has no effect on `hit` events. They depend only on the `hitSpeedThreshold` of the colliders and on the `solver.hitSpeedThreshold` option of the world, which applies to a collider without its own value.
- The function does not wake a body and does not change the current contacts.
- An unknown bit throws a `RangeError`. A call with the current value does nothing.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setActiveEvents(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ActiveEvents, addBody, addCollider, createWorld, drainEvents, getCollider, setActiveEvents, step } from '@danielsimonjr/physjs';
```

### Basic Examples

`NONE` stops the begin events of a pair. The count is 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveEvents(world, a, ActiveEvents.NONE);
step(world, 0.001);
const count = drainEvents(world).filter((e) => e.type === 'contactBegin').length;
assert.equal(count, 0);
console.log(count);
```
**Out[1]=**
```text
0
```

### Scope

`CONTACT_FORCE_EVENTS` queues 1 force event for the impact of a ball. No threshold is necessary.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setActiveEvents(world, ballShape, ActiveEvents.CONTACT_FORCE_EVENTS);
let count = 0;
for (let i = 0; i < 3 && count === 0; i++) {
  step(world, 1 / 60);
  count = drainEvents(world).filter((e) => e.type === 'contactForce').length;
}
assert.equal(count, 1);
console.log(count);
```
**Out[2]=**
```text
1
```

### Properties and Relations

One subscribed collider is enough. The pair queues 1 `contactBegin` event although the other mask is `NONE`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveEvents(world, a, ActiveEvents.NONE);
setActiveEvents(world, b, ActiveEvents.COLLISION_EVENTS);
step(world, 0.001);
const count = drainEvents(world).filter((e) => e.type === 'contactBegin').length;
assert.equal(count, 1);
console.log(count);
```
**Out[3]=**
```text
1
```

### Possible Issues

A mask with only the force flag removes the begin events. The mask is not added to the default.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveEvents(world, a, ActiveEvents.CONTACT_FORCE_EVENTS);
step(world, 0.001);
const types = [...new Set(drainEvents(world).map((e) => e.type))];
assert.equal(types.includes('contactBegin'), false);
assert.equal(types.includes('contactForce'), true);
console.log(types.includes('contactBegin'), types.includes('contactForce'));
```
**Out[4]=**
```text
false true
```

A collider handle carries no world identity. A handle from world `a` sets the mask 1 on the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveEvents(b, ca, ActiveEvents.COLLISION_EVENTS);
const masks = [getCollider(a, ca).activeEvents, getCollider(b, cb).activeEvents];
assert.deepEqual(masks, [undefined, 1]);
console.log(String(masks[0]), masks[1]);
```
**Out[5]=**
```text
undefined 1
```

## See Also

See [`drainEvents`](drainEvents.md) to read the queue, [`setColliderEventThresholds`](setColliderEventThresholds.md) for the limits, and [`setSensor`](setSensor.md) for sensor events.

[`drainEvents`](drainEvents.md) · [`setColliderEventThresholds`](setColliderEventThresholds.md) · [`setSensor`](setSensor.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1035`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L1035)

<!-- END GENERATED -->
