[PhysJS Reference](../../index.md) / [World](index.md) / setColliderContactSkin

# setColliderContactSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:967`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L967)

**Usage**

```ts
setColliderContactSkin(world, handle, distance)
```

`setColliderContactSkin(world, handle, distance)` sets the contact skin of a collider, in metres. Physical contacts then start at a gap instead of at the surface.

## Import

```ts
import { setColliderContactSkin } from '@danielsimonjr/physjs';
```

## Details

- The gap of a pair is the sum of the two skins. A contact at that gap has a depth of 0.
- The shape, the mass and the scene queries do not change.
- A pair that includes a sensor ignores both skins.
- Triangles with `fixInternalEdges` are neighbours only when their skins are equal. Give each face of a mesh the same skin.
- A change on a solid, enabled collider of an enabled body wakes the body. It also wakes the bodies that it touches or now reaches, when the masks and the joints accept the pair. A sensor, a disabled collider and a collider of a disabled body wake no body. The contact caches of this collider are cleared.
- A call with the current value does nothing.
- `distance` must be finite and not negative, or the call throws a `RangeError`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setColliderContactSkin(world: World, handle: ColliderHandle, distance: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, findContacts, getColliderContactSkin, raycast, setColliderContactSkin } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles with a gap of 0.1 m touch when one has a skin of 0.2 m. The number of contacts changes from 0 to 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addCollider(world, addBody(world, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
addCollider(world, addBody(world, { type: 'dynamic', position: [2.1, 0] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const before = findContacts(world).length;
setColliderContactSkin(world, left, 0.2);
const after = findContacts(world).length;
assert.deepEqual([before, after], [0, 1]);
console.log([before, after]);
```
**Out[1]=**
```text
[0,1]
```

### Scope

The skins of a pair add up. With 0.2 m and 0.1 m at a gap of 0.1 m, the depth is 0.2 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const h = addCollider(world, addBody(world, { type: 'dynamic' }), { shape, density: 1 });
const k = addCollider(world, addBody(world, { type: 'dynamic', position: [2.1, 0] }), { shape, density: 1 });
setColliderContactSkin(world, h, 0.2);
setColliderContactSkin(world, k, 0.1);
const { depth } = findContacts(world)[0].points[0];
assert.ok(Math.abs(depth - 0.2) < 1e-9);
console.log(depth.toFixed(6));
```
**Out[2]=**
```text
0.200000
```

### Properties and Relations

A query uses the real surface. A ray hits the circle at 4 m, not at 3 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static', position: [5, 0] }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderContactSkin(world, h, 1);
const { distance } = raycast(world, [0, 0], [1, 0]);
assert.ok(Math.abs(distance - 4) < 1e-9);
console.log(distance.toFixed(6));
```
**Out[3]=**
```text
4.000000
```

### Possible Issues

A negative skin throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
let message = '';
try {
  setColliderContactSkin(world, h, -1);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: contactSkin must be a finite number >= 0; got -1');
console.log(message);
```
**Out[4]=**
```text
RangeError: contactSkin must be a finite number >= 0; got -1
```

A collider handle carries no world identity. A handle from world `a` sets a skin of 0.5 m on the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderContactSkin(b, ca, 0.5);
const skins = [getColliderContactSkin(a, ca), getColliderContactSkin(b, cb)];
assert.deepEqual(skins, [0, 0.5]);
console.log(skins);
```
**Out[5]=**
```text
[0,0.5]
```

## See Also

See [`getColliderContactSkin`](getColliderContactSkin.md) to read the value, [`findContacts`](../collision/findContacts.md) for the contacts, and [`setSensor`](setSensor.md).

[`getColliderContactSkin`](getColliderContactSkin.md) · [`findContacts`](../collision/findContacts.md) · [`setSensor`](setSensor.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L967`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/colliders.ts#L967)

<!-- END GENERATED -->
