[PhysJS Reference](../../index.md) / [World](index.md) / setSolverGroups

# setSolverGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1060`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1060)

**Usage**

```ts
setSolverGroups(world, handle, value)
```

`setSolverGroups(world, handle, value)` sets the `{ membership, filter, groupIndex? }` filter that decides which contacts of this collider get an impulse. The contacts are still detected.

## Import

```ts
import { setSolverGroups } from '@danielsimonjr/physjs';
```

## Details

- Without a shared `groupIndex`, a contact gets an impulse only when `(a.membership & b.filter) != 0` and `(b.membership & a.filter) != 0`. A collider without solver groups behaves as if all 64 bits are set in both masks.
- `groupIndex` is an optional signed 32-bit integer. When both colliders have the same index and it is not 0, the index decides and the masks are not used: a positive index accepts the pair, and a negative index rejects it. With an index of 0, without an index, or with different indices, the masks decide. A value that is not a signed 32-bit integer throws a `RangeError`.
- A contact without an impulse still gives `contactBegin` and `contactEnd` events, and `findContacts` still reports it.
- The two colliders pass through each other when the filter rejects the pair. Other colliders of the same bodies can still collide.
- Each mask is a number from 0 to 4294967295 (32 bits) or a `bigint` from `0n` to `0xffffffffffffffffn` (64 bits). The two kinds can be mixed, and a number has no bit above bit 31. Another value throws a `RangeError`. An unknown field throws a `TypeError`.
- A solid, enabled collider wakes its body and the bodies in contact with it. A sensor or a disabled collider wakes no body. The stored contact impulses of the collider are cleared in each case.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setSolverGroups(world: World, handle: ColliderHandle, value: InteractionGroups): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, drainEvents, findContacts, getCollider, getLinearVelocity, setSolverGroups, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball passes through a wall. Its speed stays 5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setSolverGroups(world, ballShape, { membership: 1, filter: 0 });
for (let i = 0; i < 30; i++) step(world, 1 / 60);
const v = getLinearVelocity(world, ball);
assert.deepEqual(v, [5, 0]);
console.log(v);
```
**Out[1]=**
```text
[5,0]
```

### Scope

With the default masks the wall stops the ball: 0 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
for (let i = 0; i < 30; i++) step(world, 1 / 60);
const speed = Math.abs(getLinearVelocity(world, ball)[0]);
assert.ok(speed < 1e-9);
console.log(speed.toFixed(6));
```
**Out[2]=**
```text
0.000000
```

Set the filter on the ball and on the wall. The shared index -1 lets the ball pass at 5 m/s, although the masks match. Two 64-bit masks with the common group 40 stop it: 0 m/s.

**In[3]:=**
```ts
const speedWith = (groups) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const wall = addBody(world, { type: 'static', position: [2, 0] });
  const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
  const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  for (const h of [wallShape, ballShape]) setSolverGroups(world, h, groups);
  for (let i = 0; i < 30; i++) step(world, 1 / 60);
  return getLinearVelocity(world, ball)[0];
};
const passes = speedWith({ membership: 1, filter: 1, groupIndex: -1 });
const stops = speedWith({ membership: 1n << 40n, filter: 1n << 40n });
assert.equal(passes, 5);
assert.ok(Math.abs(stops) < 1e-9);
console.log(passes, Math.abs(stops).toFixed(6));
```
**Out[3]=**
```text
5 0.000000
```

### Properties and Relations

The events stay. The ball gives 1 `contactBegin` event while it passes.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static', position: [2, 0] });
const wallShape = addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.5, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0.9, 0], linearVelocity: [5, 0] });
const ballShape = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setSolverGroups(world, ballShape, { membership: 1, filter: 0 });
for (let i = 0; i < 10; i++) step(world, 1 / 60);
const begins = drainEvents(world).filter((e) => e.type === 'contactBegin').length;
assert.equal(begins, 1);
console.log(begins);
```
**Out[4]=**
```text
1
```

### Possible Issues

Solver groups do not hide a collider from detection. `findContacts` still reports 1 contact.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, a, { membership: 0, filter: 0 });
const count = findContacts(world).length;
assert.equal(count, 1);
console.log(count);
```
**Out[5]=**
```text
1
```

A collider handle carries no world identity. A handle from world `a` changes the unrelated collider of world `b` to membership 2.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(b, ca, { membership: 2, filter: 2 });
const { membership } = getCollider(b, cb).solverGroups;
assert.equal(membership, 2);
assert.equal(getCollider(a, ca).solverGroups, undefined);
console.log(membership);
```
**Out[6]=**
```text
2
```

## See Also

See [`setCollisionGroups`](setCollisionGroups.md) to remove the contact also, [`setActiveHooks`](setActiveHooks.md) for a filter function, and [`step`](step.md).

[`setCollisionGroups`](setCollisionGroups.md) · [`setActiveHooks`](setActiveHooks.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1060`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/colliders.ts#L1060)

<!-- END GENERATED -->
