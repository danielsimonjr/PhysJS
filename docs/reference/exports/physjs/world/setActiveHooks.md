[PhysJS Reference](../../index.md) / [World](index.md) / setActiveHooks

# setActiveHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1007`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1007)

**Usage**

```ts
setActiveHooks(world, handle, mask)
```

`setActiveHooks(world, handle, mask)` subscribes a collider to the pair filter functions that `step` receives. `mask` is a bitwise OR of `ActiveHooks` values, or `undefined` to remove the subscription.

## Import

```ts
import { setActiveHooks } from '@danielsimonjr/physjs';
```

## Details

- `FILTER_CONTACT_PAIRS` (1) calls `filterContactPair` for solid pairs. `FILTER_INTERSECTION_PAIRS` (2) calls `filterIntersectionPair` for pairs with a sensor. `ALL` is 3.
- A pair is filtered when at least one of its two colliders has the flag. The default is no call.
- `filterContactPair` returns `null` to drop the pair, `SolverFlags.EMPTY` to keep events without an impulse, or `SolverFlags.COMPUTE_IMPULSE` for a normal contact.
- The functions are an argument of `step`. The mask is part of the collider record.
- A change on a solid, enabled collider wakes its body, and the bodies in contact with it when the solver groups accept the pair. A sensor or a disabled collider wakes no body.
- An unknown bit throws a `RangeError`. A call with the current value does nothing.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setActiveHooks(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ActiveHooks, addBody, addCollider, createWorld, drainEvents, getCollider, getLinearVelocity, setActiveHooks, SolverFlags, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A filter drops the pair of a ball and a wall. The ball passes at 5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setActiveHooks(world, ballShape, ActiveHooks.FILTER_CONTACT_PAIRS);
const hooks = { filterContactPair: () => null };
for (let i = 0; i < 30; i++) step(world, 1 / 60, hooks);
const v = getLinearVelocity(world, ball);
assert.deepEqual(v, [5, 0]);
console.log(v);
```
**Out[1]=**
```text
[5,0]
```

### Scope

`SolverFlags.EMPTY` removes the impulse and keeps the event: 1 `contactBegin`, and the speed stays 5 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setActiveHooks(world, ballShape, ActiveHooks.FILTER_CONTACT_PAIRS);
const hooks = { filterContactPair: () => SolverFlags.EMPTY };
for (let i = 0; i < 10; i++) step(world, 1 / 60, hooks);
const begins = drainEvents(world).filter((e) => e.type === 'contactBegin').length;
const speed = getLinearVelocity(world, ball)[0];
assert.deepEqual([begins, speed], [1, 5]);
console.log([begins, speed]);
```
**Out[2]=**
```text
[1,5]
```

### Properties and Relations

The filter gets the handles of the pair. Here it sees the wall and the ball.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setActiveHooks(world, wallShape, ActiveHooks.ALL);
const seen = new Set();
const hooks = {
  filterContactPair(colliderA, colliderB) {
    seen.add(colliderA + ':' + colliderB);
    return SolverFlags.COMPUTE_IMPULSE;
  },
};
for (let i = 0; i < 5; i++) step(world, 1 / 60, hooks);
const pairs = [...seen];
assert.deepEqual(pairs, [wallShape + ':' + ballShape]);
console.log(pairs);
```
**Out[3]=**
```text
["1:2"]
```

### Possible Issues

Without a subscription the filter is not called. The wall stops the ball, and the call count is 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
let calls = 0;
const hooks = { filterContactPair: () => { calls++; return null; } };
for (let i = 0; i < 30; i++) step(world, 1 / 60, hooks);
const speed = Math.abs(getLinearVelocity(world, ball)[0]);
assert.equal(calls, 0);
assert.ok(speed < 1e-9);
console.log(calls, speed.toFixed(6));
```
**Out[4]=**
```text
0 0.000000
```

A collider handle carries no world identity. A handle from world `a` sets the mask 3 on the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveHooks(b, ca, ActiveHooks.ALL);
const masks = [getCollider(a, ca).activeHooks, getCollider(b, cb).activeHooks];
assert.deepEqual(masks, [undefined, 3]);
console.log(String(masks[0]), masks[1]);
```
**Out[5]=**
```text
undefined 3
```

## See Also

See [`step`](step.md) for the hooks argument, [`setSolverGroups`](setSolverGroups.md) and [`setCollisionGroups`](setCollisionGroups.md) for static masks, and [`setActiveEvents`](setActiveEvents.md).

[`step`](step.md) · [`setSolverGroups`](setSolverGroups.md) · [`setCollisionGroups`](setCollisionGroups.md) · [`setActiveEvents`](setActiveEvents.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1007`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1007)

<!-- END GENERATED -->
