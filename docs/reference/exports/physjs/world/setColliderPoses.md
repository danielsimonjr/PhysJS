[PhysJS Reference](../../index.md) / [World](index.md) / setColliderPoses

# setColliderPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1666`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1666)

**Usage**

```ts
setColliderPoses(world, edits)
```

`setColliderPoses(world, edits)` moves one or more colliders relative to their bodies in one operation. Each edit gives a new pose in world coordinates or in body coordinates.

## Import

```ts
import { setColliderPoses } from '@danielsimonjr/physjs';
```

## Details

- An edit is `{ handle, space?, position?, rotation? }`. It needs `position`, `rotation` or both. A missing part keeps its value in the body frame.
- `space` is `"world"` by default. With `"body"`, the values are relative to the authored body origin.
- `rotation` is a quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D. A 3-D quaternion is normalized; a zero quaternion throws a `RangeError`.
- All edits refer to the world before the call. The shapes, the materials and the handles stay, and the authored origin of each body does not move. With `massFrame: "automatic"`, `getPosition` and `getRotation` can change, because the solver frame moves to the new centre of mass.
- The operation is atomic. A dynamic body must keep its centre of mass at the body origin and, in 3-D, its principal axes, or `massFrame` must be `"automatic"`. If not, the call throws a `RangeError` and nothing changes.
- A segment of a chain, a packed voxel collider, and two edits for one handle throw a `RangeError`.
- The call can wake the bodies of the edited colliders, and the bodies that are in contact with them, that they now reach, or that are joined to them. The contact caches of the colliders are cleared.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws a `RangeError`.

### TypeScript signatures

```ts
function setColliderPoses(world: World, edits: readonly ColliderPoseEdit[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, createWorld, getBodyMassProperties, getColliderPose, setColliderPoses } from '@danielsimonjr/physjs';
```

### Basic Examples

Move a collider of a static body to the world point `[4, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [1, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderPoses(world, [{ handle: h, position: [4, 0] }]);
const { position } = getColliderPose(world, h);
assert.deepEqual(position, [4, 0]);
console.log(position);
```
**Out[1]=**
```text
[4,0]
```

### Scope

In body space, the position `[3, 0]` is an offset from the body at `[1, 0]`. The world position is `[4, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', position: [1, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderPoses(world, [{ handle: h, space: 'body', position: [3, 0] }]);
const { position } = getColliderPose(world, h);
assert.deepEqual(position, [4, 0]);
console.log(position);
```
**Out[2]=**
```text
[4,0]
```

A 3-D rotation of pi/2 about x is `[cos(pi/4), sin(pi/4), 0, 0]`. The input `[1, 1, 0, 0]` is normalized to it.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const h = addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 });
setColliderPoses(world, [{ handle: h, rotation: [1, 1, 0, 0] }]);
const { rotation } = getColliderPose(world, h);
const expected = [Math.SQRT1_2, Math.SQRT1_2, 0, 0];
assert.ok(rotation.every((x, i) => Math.abs(x - expected[i]) < 1e-12));
console.log(rotation.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["0.707107","0.707107","0.000000","0.000000"]
```

### Properties and Relations

Move both parts of a compound together to keep the balance. The moment grows from 2.333333 to 8.333333 kg m^2.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const [p, q] = addColliders(world, body, [
  { shape, density: 1, offset: [-1, 0] },
  { shape, density: 1, offset: [1, 0] },
]);
const before = getBodyMassProperties(world, body).principalInertia[0];
setColliderPoses(world, [
  { handle: p, position: [-2, 0] },
  { handle: q, position: [2, 0] },
]);
const after = getBodyMassProperties(world, body).principalInertia[0];
assert.ok(Math.abs(before - 7 / 3) < 1e-12 && Math.abs(after - 25 / 3) < 1e-12);
console.log(before.toFixed(6), after.toFixed(6));
```
**Out[4]=**
```text
2.333333 8.333333
```

### Possible Issues

A move of the only mass-bearing collider of a dynamic body throws, because the centre of mass would leave the body origin. The position stays `[0, 0]`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
let threw = false;
try {
  setColliderPoses(world, [{ handle: h, position: [1, 0] }]);
} catch (error) {
  threw = error instanceof RangeError;
}
const { position } = getColliderPose(world, h);
assert.equal(threw, true);
assert.deepEqual(position, [0, 0]);
console.log(threw, position);
```
**Out[5]=**
```text
true [0,0]
```

A collider handle carries no world identity. A handle from world `a` moves the unrelated collider of world `b` to `[3, 0]`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 1 };
const ca = addCollider(a, addBody(a, { type: 'static' }), { shape, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'static' }), { shape, density: 1 });
setColliderPoses(b, [{ handle: ca, position: [3, 0] }]);
const positions = [getColliderPose(a, ca).position, getColliderPose(b, cb).position];
assert.deepEqual(positions, [[0, 0], [3, 0]]);
console.log(positions);
```
**Out[6]=**
```text
[[0,0],[3,0]]
```

## See Also

See [`getColliderPose`](getColliderPose.md) to read a pose, [`setColliderShapes`](setColliderShapes.md) to change geometry and pose together, [`setBodyOriginPose`](setBodyOriginPose.md) to move the body, and [`principalCompound`](principalCompound.md).

[`getColliderPose`](getColliderPose.md) · [`setColliderShapes`](setColliderShapes.md) · [`setBodyOriginPose`](setBodyOriginPose.md) · [`principalCompound`](principalCompound.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1666`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/world/colliders.ts#L1666)

<!-- END GENERATED -->
