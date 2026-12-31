[PhysJS Reference](../../index.md) / [World](index.md) / setCollisionGroups

# setCollisionGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:920`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L920)

**Usage**

```ts
setCollisionGroups(world, handle, value)
```

`setCollisionGroups(world, handle, value)` sets the `{ membership, filter }` masks that decide which colliders this collider can touch. A pair is detected only when `(a.membership & b.filter) != 0` and `(b.membership & a.filter) != 0`.

## Import

```ts
import { setCollisionGroups } from '@danielsimonjr/physjs';
```

## Details

- `membership` holds the groups of this collider. `filter` holds the groups that it accepts. Both sides must accept the other side.
- A collider without masks behaves as if all 32 bits are set in both masks.
- A rejected pair has no contact, no impulse and no begin event. This includes sensors. A pair that touched before the call queues its `contactEnd` or `sensorEnd` event at the next step.
- Scene queries use these masks only when the query has a `groups` filter.
- Each mask is an unsigned 32-bit integer, from 0 to 4294967295. Another value throws a `RangeError`. An unknown field throws a `TypeError`.
- A solid, enabled collider wakes its body and the bodies in contact with it. A sensor or a disabled collider wakes no body. The stored contact impulses of the collider are cleared in each case.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setCollisionGroups(world: World, handle: ColliderHandle, value: InteractionGroups): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, findContacts, getCollider, raycast, setCollisionGroups, setSolverGroups } from '@danielsimonjr/physjs';
```

### Basic Examples

Two overlapping circles in groups that do not accept each other have 0 contacts.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
const before = findContacts(world).length;
setCollisionGroups(world, a, { membership: 0b01, filter: 0b01 });
setCollisionGroups(world, b, { membership: 0b10, filter: 0b10 });
const after = findContacts(world).length;
assert.deepEqual([before, after], [1, 0]);
console.log([before, after]);
```
**Out[1]=**
```text
[1,0]
```

### Scope

A mask on one side is enough to reject a pair. The other collider has all bits set. The count is 0.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, a, { membership: 1, filter: 0 });
const count = findContacts(world).length;
assert.equal(count, 0);
console.log(count);
```
**Out[2]=**
```text
0
```

### Properties and Relations

Collision groups remove the contact. Solver groups keep it and remove only the impulse, so the counts are 1 and 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, a, { membership: 1, filter: 0 });
const solver = findContacts(world).length;
setCollisionGroups(world, a, { membership: 1, filter: 0 });
const collision = findContacts(world).length;
assert.deepEqual([solver, collision], [1, 0]);
console.log([solver, collision]);
```
**Out[3]=**
```text
[1,0]
```

A query without `groups` still finds the collider at 4 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static', position: [5, 0] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, h, { membership: 0, filter: 0 });
const { distance } = raycast(world, [0, 0], [1, 0]);
assert.ok(Math.abs(distance - 4) < 1e-9);
console.log(distance.toFixed(6));
```
**Out[4]=**
```text
4.000000
```

### Possible Issues

A signed value from a bit operation can be negative. `~1` is -2 and throws. Use `~1 >>> 0`, which is 4294967294.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
let threw = false;
try {
  setCollisionGroups(world, a, { membership: 1, filter: ~1 });
} catch (error) {
  threw = error instanceof RangeError;
}
setCollisionGroups(world, a, { membership: 1, filter: ~1 >>> 0 });
const { filter } = getCollider(world, a).collisionGroups;
assert.equal(~1, -2);
assert.equal(threw, true);
assert.equal(filter, 4294967294);
console.log(threw, filter);
```
**Out[5]=**
```text
true 4294967294
```

A collider handle carries no world identity. A handle from world `a` changes the unrelated collider of world `b` to membership 2.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(b, ca, { membership: 2, filter: 2 });
const { membership } = getCollider(b, cb).collisionGroups;
assert.equal(membership, 2);
assert.equal(getCollider(a, ca).collisionGroups, undefined);
console.log(membership);
```
**Out[6]=**
```text
2
```

## See Also

See [`setSolverGroups`](setSolverGroups.md) to remove only the impulses, [`setActiveCollisionTypes`](setActiveCollisionTypes.md) for body types, [`setSensor`](setSensor.md), and [`findContacts`](../collision/findContacts.md).

[`setSolverGroups`](setSolverGroups.md) · [`setActiveCollisionTypes`](setActiveCollisionTypes.md) · [`setSensor`](setSensor.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L920`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L920)

<!-- END GENERATED -->
