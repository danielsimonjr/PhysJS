[PhysJS Reference](../../index.md) / [World](index.md) / setActiveCollisionTypes

# setActiveCollisionTypes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1006`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1006)

**Usage**

```ts
setActiveCollisionTypes(world, handle, mask)
```

`setActiveCollisionTypes(world, handle, mask)` sets the pairs of body types that this collider can touch. `mask` is a bitwise OR of `ActiveCollisionTypes` values, or `undefined` to remove the explicit mask.

## Import

```ts
import { setActiveCollisionTypes } from '@danielsimonjr/physjs';
```

## Details

- Without a mask on both colliders, a pair needs a dynamic body or a sensor. Two static or kinematic solids do not touch.
- When one collider has a mask, the pair is accepted when either mask accepts the two body types. The other collider then uses `ActiveCollisionTypes.DEFAULT` when it has no mask.
- `DEFAULT` is 15: it accepts pairs with a dynamic body. `ALL` accepts all pairs except two static bodies. `EVERY_PAIR` also accepts two static bodies.
- The group masks and the other rules still apply.
- The touching pairs change at the next step. A change on a solid, enabled collider wakes its body, and the bodies in contact with it when the solver groups accept the pair. A sensor or a disabled collider wakes no body.
- Two bodies that are not dynamic get no velocity change from the contact. The use of the mask is events and detection.
- An unknown bit throws a `RangeError`. A call with the current value does nothing.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setActiveCollisionTypes(world: World, handle: ColliderHandle, mask: number | undefined): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ActiveCollisionTypes, addBody, addCollider, createWorld, findContacts, getCollider, setActiveCollisionTypes } from '@danielsimonjr/physjs';
```

### Basic Examples

A kinematic platform overlaps a static wall. By default there are 0 contacts. With `KINEMATIC_FIXED` there is 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
const lift = addCollider(world, addBody(world, { type: 'kinematic-velocity', position: [1, 0] }), { shape, density: 1 });
const before = findContacts(world).length;
setActiveCollisionTypes(world, lift, ActiveCollisionTypes.KINEMATIC_FIXED);
const after = findContacts(world).length;
assert.deepEqual([before, after], [0, 1]);
console.log([before, after]);
```
**Out[1]=**
```text
[0,1]
```

### Scope

`EVERY_PAIR` finds 1 contact of two static bodies. `ALL` finds 0.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
const h = addCollider(world, addBody(world, { type: 'static', position: [1, 0] }), { shape, density: 1 });
setActiveCollisionTypes(world, h, ActiveCollisionTypes.ALL);
const all = findContacts(world).length;
setActiveCollisionTypes(world, h, ActiveCollisionTypes.EVERY_PAIR);
const every = findContacts(world).length;
assert.deepEqual([all, every], [0, 1]);
console.log([all, every]);
```
**Out[2]=**
```text
[0,1]
```

### Properties and Relations

`undefined` removes the mask. The contact count returns to 0.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
const h = addCollider(world, addBody(world, { type: 'kinematic-velocity', position: [1, 0] }), { shape, density: 1 });
setActiveCollisionTypes(world, h, ActiveCollisionTypes.ALL);
setActiveCollisionTypes(world, h, undefined);
const count = findContacts(world).length;
assert.equal(count, 0);
console.log(count);
```
**Out[3]=**
```text
0
```

### Possible Issues

`NONE` on one collider does not switch off a dynamic pair, because the other collider still uses `DEFAULT`. The count is 1, and it is 0 when both have `NONE`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic' });
const right = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveCollisionTypes(world, a, ActiveCollisionTypes.NONE);
const one = findContacts(world).length;
setActiveCollisionTypes(world, b, ActiveCollisionTypes.NONE);
const both = findContacts(world).length;
assert.deepEqual([one, both], [1, 0]);
console.log([one, both]);
```
**Out[4]=**
```text
[1,0]
```

A collider handle carries no world identity. A handle from world `a` sets the mask 1 on the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setActiveCollisionTypes(b, ca, ActiveCollisionTypes.DYNAMIC_DYNAMIC);
const masks = [getCollider(a, ca).activeCollisionTypes, getCollider(b, cb).activeCollisionTypes];
assert.deepEqual(masks, [undefined, 1]);
console.log(String(masks[0]), masks[1]);
```
**Out[5]=**
```text
undefined 1
```

## See Also

See [`setCollisionGroups`](setCollisionGroups.md) for group masks, [`setActiveHooks`](setActiveHooks.md) for a filter function, [`setSensor`](setSensor.md), and [`findContacts`](../collision/findContacts.md).

[`setCollisionGroups`](setCollisionGroups.md) · [`setActiveHooks`](setActiveHooks.md) · [`setSensor`](setSensor.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1006`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1006)

<!-- END GENERATED -->
