[PhysJS Reference](../../index.md) / [World](index.md) / getBodyMassFrame

# getBodyMassFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L58)

**Usage**

```ts
getBodyMassFrame(world, body)
```

`getBodyMassFrame(world, body)` returns `{ position, rotation }`: the centre of mass and the principal axes of a body, relative to its authored frame.

## Import

```ts
import { getBodyMassFrame } from '@danielsimonjr/physjs';
```

## Details

- The authored frame is the frame of the `offset` and `rotation` values of the colliders. The solver frame has its origin at the centre of mass.
- `position` is in metres. `rotation` is a unit quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D.
- Only a body with `massFrame: "automatic"` can have a different frame. All other bodies give a zero position and no rotation.
- For a dynamic or kinematic-position body with an automatic frame, the frame changes when mass-bearing colliders are added, removed or changed. On the other types, collider changes do not change the frame.
- The pose of the solver frame is the authored pose combined with this frame. `getPosition` and `getRotation` give the solver pose, and `getBodyOriginPose` gives the authored pose.
- The arrays are copies.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyMassFrame(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyMassFrame, getBodyOriginPose, getPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

A collider at an offset of 2 m puts the centre of mass at `[2, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const { position } = getBodyMassFrame(world, body);
assert.deepEqual(position, [2, 0]);
console.log(position);
```
**Out[1]=**
```text
[2,0]
```

### Scope

A body without an automatic frame gives the identity. In 3-D it is `[1, 0, 0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [5, 5, 5] });
const frame = getBodyMassFrame(world, body);
assert.deepEqual(frame, { position: [0, 0, 0], rotation: [1, 0, 0, 0] });
console.log(frame);
```
**Out[2]=**
```text
{"position":[0,0,0],"rotation":[1,0,0,0]}
```

### Properties and Relations

The authored origin plus the turned frame position is the body position. For a turn of pi/2, the offset of 2 m along body x is 2 m along world y.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', rotation: [Math.PI / 2] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const { position: local } = getBodyMassFrame(world, body);
const origin = getBodyOriginPose(world, body).position;
const centre = getPosition(world, body);
assert.deepEqual(local, [2, 0]);
assert.ok(Math.hypot(...origin) < 1e-12);
assert.ok(Math.abs(centre[0]) < 1e-12 && Math.abs(centre[1] - 2) < 1e-12);
console.log(local, centre.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
[2,0] ["0.000000","2.000000"]
```

### Possible Issues

The frame follows collider edits. A second equal collider at `[-2, 0]` moves the centre back to `[0, 0]`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [-2, 0] });
const position = getBodyMassFrame(world, body).position.map((x) => x + 0);
assert.ok(position.every((x) => Math.abs(x) < 1e-12));
console.log(position.map((x) => Math.abs(x).toFixed(6)));
```
**Out[4]=**
```text
["0.000000","0.000000"]
```

A handle carries no world identity. The handle from world `a` reads the frame `[2, 0]` of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', massFrame: 'automatic' });
addCollider(b, other, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const { position } = getBodyMassFrame(b, fromA);
assert.deepEqual(position, [2, 0]);
console.log(position);
```
**Out[5]=**
```text
[2,0]
```

## See Also

See [`getBodyOriginPose`](getBodyOriginPose.md) for the authored pose, [`addBody`](addBody.md) for `massFrame`, [`getColliderPlacement`](getColliderPlacement.md), and [`principalCompound`](principalCompound.md).

[`getBodyOriginPose`](getBodyOriginPose.md) · [`addBody`](addBody.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`principalCompound`](principalCompound.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/mass-frame.ts#L58)

<!-- END GENERATED -->
