[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPose

# getColliderPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1611`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1611)

**Usage**

```ts
getColliderPose(world, handle)
```

`getColliderPose(world, handle)` returns `{ shape, position, rotation }`: a copy of the shape of a collider and its pose in world coordinates.

## Import

```ts
import { getColliderPose } from '@danielsimonjr/physjs';
```

## Details

- `position` is in metres. It has 3 components in a 3-D world and 2 components in a 2-D world.
- `rotation` is a unit quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D.
- The pose is the body pose combined with the local offset and rotation of the collider.
- The result is a copy. You can give it to the geometry functions, such as `shapeDistance`, without a world.
- The function reads the current body pose. After a step, call it again.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function getColliderPose(world: World, handle: ColliderHandle): { shape: ShapeDescriptor; position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getColliderPose, setPosition, shapeDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

A collider at an offset of `[1, 0]` on a body at `[5, 0]` with a turn of pi/2 is at `[5, 1]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [5, 0], rotation: [Math.PI / 2] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [1, 0] });
const { position, rotation } = getColliderPose(world, h);
assert.ok(Math.abs(position[0] - 5) < 1e-12 && Math.abs(position[1] - 1) < 1e-12);
assert.ok(Math.abs(rotation[0] - Math.PI / 2) < 1e-12);
console.log(position.map((x) => x.toFixed(6)), rotation[0].toFixed(6));
```
**Out[1]=**
```text
["5.000000","1.000000"] 1.570796
```

### Scope

In 3-D the rotation is a quaternion. Two turns of pi/4 about z, one from the body and one from the collider, give pi/2: `[cos(pi/4), 0, 0, sin(pi/4)]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const q = [Math.cos(Math.PI / 8), 0, 0, Math.sin(Math.PI / 8)];
const body = addBody(world, { type: 'static', rotation: q });
const h = addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1, rotation: q });
const { rotation } = getColliderPose(world, h);
const expected = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
assert.ok(rotation.every((x, i) => Math.abs(x - expected[i]) < 1e-12));
console.log(rotation.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.707107","0.000000","0.000000","0.707107"]
```

### Properties and Relations

The result works with `shapeDistance`. Two circles of radius 1 m at a distance of 5 m have a gap of 3 m.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const p = addCollider(world, addBody(world, { type: 'static' }), { shape, density: 1 });
const q = addCollider(world, addBody(world, { type: 'static', position: [5, 0] }), { shape, density: 1 });
const { distance } = shapeDistance(getColliderPose(world, p), getColliderPose(world, q));
assert.ok(Math.abs(distance - 3) < 1e-9);
console.log(distance.toFixed(6));
```
**Out[3]=**
```text
3.000000
```

### Possible Issues

The pose is a copy from the time of the call. It stays `[0, 0]` when the body moves to `[9, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const old = getColliderPose(world, h).position;
setPosition(world, body, [9, 0]);
const now = getColliderPose(world, h).position;
assert.deepEqual([old, now], [[0, 0], [9, 0]]);
console.log(old, now);
```
**Out[4]=**
```text
[0,0] [9,0]
```

A collider handle carries no world identity. A handle from world `a` returns the pose `[7, 7]` of the unrelated collider of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const ca = addCollider(a, addBody(a, { type: 'static' }), { shape, density: 1 });
addCollider(b, addBody(b, { type: 'static', position: [7, 7] }), { shape, density: 1 });
const { position } = getColliderPose(b, ca);
assert.deepEqual(position, [7, 7]);
console.log(position);
```
**Out[5]=**
```text
[7,7]
```

## See Also

See [`setColliderPoses`](setColliderPoses.md) to move colliders, [`getColliderPlacement`](getColliderPlacement.md) for the pose in the authored body frame, [`shapeDistance`](../collision/shapeDistance.md), and [`getCollider`](getCollider.md).

[`setColliderPoses`](setColliderPoses.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`shapeDistance`](../collision/shapeDistance.md) · [`getCollider`](getCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1611`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/colliders.ts#L1611)

<!-- END GENERATED -->
