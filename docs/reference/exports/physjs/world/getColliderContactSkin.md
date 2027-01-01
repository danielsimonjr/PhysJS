[PhysJS Reference](../../index.md) / [World](index.md) / getColliderContactSkin

# getColliderContactSkin

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:969`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L969)

**Usage**

```ts
getColliderContactSkin(world, handle)
```

`getColliderContactSkin(world, handle)` returns the contact skin of a collider, in metres. The default is 0.

## Import

```ts
import { getColliderContactSkin } from '@danielsimonjr/physjs';
```

## Details

- The skin is a distance that is added around the shape for physical contacts only. Two colliders rest at a gap equal to the sum of their skins.
- A sensor keeps its value, but the value has no effect while the collider is a sensor.
- The function does not change the world. It also accepts a packed collider of a voxel grid.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function getColliderContactSkin(world: World, handle: ColliderHandle): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getColliderContactSkin, setColliderContactSkin } from '@danielsimonjr/physjs';
```

### Basic Examples

A new collider has a skin of 0 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const skin = getColliderContactSkin(world, h);
assert.equal(skin, 0);
console.log(skin);
```
**Out[1]=**
```text
0
```

### Scope

Read a skin of 0.02 m from the descriptor.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1, contactSkin: 0.02 });
const skin = getColliderContactSkin(world, h);
assert.equal(skin, 0.02);
console.log(skin);
```
**Out[2]=**
```text
0.02
```

### Properties and Relations

`setColliderContactSkin` sets the value: 0.1 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderContactSkin(world, h, 0.1);
const skin = getColliderContactSkin(world, h);
assert.equal(skin, 0.1);
console.log(skin);
```
**Out[3]=**
```text
0.1
```

### Possible Issues

A handle that is not live throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
let message = '';
try {
  getColliderContactSkin(world, 7);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: collider handle 7 is not a live collider in this world');
console.log(message);
```
**Out[4]=**
```text
RangeError: collider handle 7 is not a live collider in this world
```

A collider handle carries no world identity. A handle from world `a` reads the skin of 0.5 m of the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderContactSkin(b, cb, 0.5);
const skin = getColliderContactSkin(b, ca);
assert.equal(skin, 0.5);
console.log(skin);
```
**Out[5]=**
```text
0.5
```

## See Also

See [`setColliderContactSkin`](setColliderContactSkin.md) to change the value, and [`getCollider`](getCollider.md) for the full record.

[`setColliderContactSkin`](setColliderContactSkin.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L969`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L969)

<!-- END GENERATED -->
