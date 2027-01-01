[PhysJS Reference](../../index.md) / [World](index.md) / setCollisionGroups

# setCollisionGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1059`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1059)

**Usage**

```ts
setCollisionGroups(world, handle, value)
```

`setCollisionGroups(world, handle, value)` sets the `{ membership, filter, groupIndex? }` filter that decides which colliders this collider can touch. Without a shared `groupIndex`, a pair is detected only when `(a.membership & b.filter) != 0` and `(b.membership & a.filter) != 0`.

## Import

```ts
import { setCollisionGroups } from '@danielsimonjr/physjs';
```

## Details

- `membership` holds the groups of this collider. `filter` holds the groups that it accepts. Both sides must accept the other side.
- `groupIndex` is an optional signed 32-bit integer. When both colliders have the same index and it is not 0, the index decides and the masks are not used: a positive index accepts the pair, and a negative index rejects it. With an index of 0, without an index, or with different indices, the masks decide. A value that is not a signed 32-bit integer throws a `RangeError`. The other pair rules still apply, for example the rule that two colliders of one body never touch.
- A collider without masks behaves as if all 64 bits are set in both masks.
- A rejected pair has no contact, no impulse and no begin event. This includes sensors. A pair that touched before the call queues its `contactEnd` or `sensorEnd` event at the next step.
- Scene queries use this filter only when the query has a `groups` filter. The same rules then apply, with `groupIndex` and 64-bit masks.
- Each mask is a number from 0 to 4294967295 (32 bits) or a `bigint` from `0n` to `0xffffffffffffffffn` (64 bits). The two kinds can be mixed, and a number has no bit above bit 31. Another value throws a `RangeError`. An unknown field throws a `TypeError`.
- A solid, enabled collider wakes its body and the bodies in contact with it. A sensor or a disabled collider wakes no body. The stored contact impulses of the collider are cleared in each case.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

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

A `bigint` mask gives 64 groups. Two colliders in group 40 touch, so the count is 1. A 32-bit mask with all its bits set does not contain group 40, and the count is 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const a = addCollider(world, addBody(world, { type: 'dynamic' }), { shape, density: 1 });
const b = addCollider(world, addBody(world, { type: 'dynamic', position: [1.5, 0] }), { shape, density: 1 });
const group40 = { membership: 1n << 40n, filter: 1n << 40n };
setCollisionGroups(world, a, group40);
setCollisionGroups(world, b, group40);
const same = findContacts(world).length;
setCollisionGroups(world, b, { membership: 0xffffffff, filter: 0xffffffff });
const low = findContacts(world).length;
assert.deepEqual([same, low], [1, 0]);
assert.equal(getCollider(world, a).collisionGroups.filter, 1099511627776n);
console.log([same, low]);
```
**Out[3]=**
```text
[1,0]
```

### Properties and Relations

Collision groups remove the contact. Solver groups keep it and remove only the impulse, so the counts are 1 and 0.

**In[4]:=**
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
**Out[4]=**
```text
[1,0]
```

A shared `groupIndex` replaces the masks. The index 3 accepts a pair with empty masks (1 contact). The index -3 rejects a pair with equal masks (0 contacts). With the different indices 3 and -3, the equal masks decide (1 contact).

**In[5]:=**
```ts
const count = (first, second) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  [first, second].forEach((groups, i) => {
    const body = addBody(world, { type: 'dynamic', position: [1.5 * i, 0] });
    const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
    setCollisionGroups(world, h, groups);
  });
  return findContacts(world).length;
};
const none = { membership: 0, filter: 0 };
const one = { membership: 1, filter: 1 };
const counts = [
  count({ ...none, groupIndex: 3 }, { ...none, groupIndex: 3 }),
  count({ ...one, groupIndex: -3 }, { ...one, groupIndex: -3 }),
  count({ ...one, groupIndex: 3 }, { ...one, groupIndex: -3 }),
];
assert.deepEqual(counts, [1, 0, 1]);
console.log(counts);
```
**Out[5]=**
```text
[1,0,1]
```

A query without `groups` still finds the collider at 4 m.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static', position: [5, 0] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, h, { membership: 0, filter: 0 });
const { distance } = raycast(world, [0, 0], [1, 0]);
assert.ok(Math.abs(distance - 4) < 1e-9);
console.log(distance.toFixed(6));
```
**Out[6]=**
```text
4.000000
```

### Possible Issues

A signed value from a bit operation can be negative. `~1` is -2 and throws. Use `~1 >>> 0`, which is 4294967294.

**In[7]:=**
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
**Out[7]=**
```text
true 4294967294
```

A collider handle carries no world identity. A handle from world `a` changes the unrelated collider of world `b` to membership 2.

**In[8]:=**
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
**Out[8]=**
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
- Source [`functions/src/world/colliders.ts#L1059`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1059)

<!-- END GENERATED -->
