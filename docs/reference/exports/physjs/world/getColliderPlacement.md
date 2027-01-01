[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPlacement

# getColliderPlacement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/mass-frame.ts#L120)

**Usage**

```ts
getColliderPlacement(world, handle)
```

`getColliderPlacement(world, handle)` returns `{ offset, rotation }`: the local pose of a collider in the authored frame of its body.

## Import

```ts
import { getColliderPlacement } from '@danielsimonjr/physjs';
```

## Details

- The result has the form of the `offset` and `rotation` fields of a collider descriptor, so you can use it for an edit.
- `offset` is in metres. `rotation` is a unit quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D.
- For a body with `massFrame: "automatic"`, the placement stays as you gave it. For a dynamic or kinematic-position body, the `offset` in the record of `getCollider` is then relative to the centre of mass.
- A collider without an offset or a rotation gives zeros and no rotation.
- The arrays are copies.
- A handle that names no live collider throws a `RangeError` (`expected live collider`).
- A collider handle holds no world identity. A handle from another world can name an unrelated live collider of `world`, and the call then returns its placement.

### TypeScript signatures

```ts
function getColliderPlacement(world: World, handle: ColliderHandle): { offset: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getCollider, getColliderPlacement, getColliderPose } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the offset of a collider.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [3, 0] });
const { offset, rotation } = getColliderPlacement(world, h);
assert.deepEqual([offset, rotation], [[3, 0], [0]]);
console.log(offset, rotation);
```
**Out[1]=**
```text
[3,0] [0]
```

### Scope

In 3-D the rotation is a quaternion. The default is `[1, 0, 0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const h = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const placement = getColliderPlacement(world, h);
assert.deepEqual(placement, { offset: [0, 0, 0], rotation: [1, 0, 0, 0] });
console.log(placement);
```
**Out[2]=**
```text
{"offset":[0,0,0],"rotation":[1,0,0,0]}
```

### Properties and Relations

With an automatic mass frame, the placement keeps the authored offset `[2, 0]`. The stored record has the offset 0 from the centre of mass.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const { offset } = getColliderPlacement(world, h);
const stored = getCollider(world, h).offset;
assert.deepEqual(offset, [2, 0]);
assert.ok(stored.every((x) => Math.abs(x) < 1e-12));
console.log(offset, stored.map((x) => Math.abs(x)));
```
**Out[3]=**
```text
[2,0] [0,0,0]
```

### Possible Issues

The result is a local pose. The world position of the collider is `[13, 0]`, not `[3, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [3, 0] });
const local = getColliderPlacement(world, h).offset;
const global = getColliderPose(world, h).position;
assert.deepEqual([local, global], [[3, 0], [13, 0]]);
console.log(local, global);
```
**Out[4]=**
```text
[3,0] [13,0]
```

A collider handle carries no world identity. The handle from world `a` reads the placement of the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const ca = addCollider(a, addBody(a, { type: 'static' }), { shape, density: 1 });
addCollider(b, addBody(b, { type: 'static' }), { shape, density: 1, offset: [9, 0] });
const { offset } = getColliderPlacement(b, ca);
assert.deepEqual(offset, [9, 0]);
console.log(offset);
```
**Out[5]=**
```text
[9,0]
```

## See Also

See [`getColliderPose`](getColliderPose.md) for the world pose, [`setColliderPoses`](setColliderPoses.md) to move a collider, [`getBodyMassFrame`](getBodyMassFrame.md), and [`getCollider`](getCollider.md).

[`getColliderPose`](getColliderPose.md) · [`setColliderPoses`](setColliderPoses.md) · [`getBodyMassFrame`](getBodyMassFrame.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/mass-frame.ts#L120)

<!-- END GENERATED -->
