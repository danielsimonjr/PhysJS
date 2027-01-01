[PhysJS Reference](../../index.md) / [World](index.md) / getBodyOriginPose

# getBodyOriginPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:73`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mass-frame.ts#L73)

**Usage**

```ts
getBodyOriginPose(world, body)
```

`getBodyOriginPose(world, body)` returns `{ position, rotation }`: the world pose of the authored frame of a body.

## Import

```ts
import { getBodyOriginPose } from '@danielsimonjr/physjs';
```

## Details

- The authored frame is the frame of the `offset` and `rotation` values of the colliders. It does not move when the centre of mass changes.
- For a body without `massFrame: "automatic"`, the result is equal to `getPosition` and `getRotation`.
- `position` is in metres. `rotation` is a unit quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D.
- Use this pose to draw a model whose origin is the authored origin.
- The arrays are copies.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyOriginPose(world: World, body: BodyHandle): { position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getBodyOriginPose, getPosition, setAngularVelocity, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The authored origin is at `[10, 0]`, and the centre of mass is at `[12, 0]`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
const origin = getBodyOriginPose(world, body).position;
const centre = getPosition(world, body);
assert.deepEqual([origin, centre], [[10, 0], [12, 0]]);
console.log(origin, centre);
```
**Out[1]=**
```text
[10,0] [12,0]
```

### Scope

In 3-D the rotation is a quaternion. A turn of pi/2 about z is `[cos(pi/4), 0, 0, sin(pi/4)]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const half = Math.PI / 4;
const body = addBody(world, { type: 'static', rotation: [Math.cos(half), 0, 0, Math.sin(half)] });
const { rotation } = getBodyOriginPose(world, body);
const expected = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
assert.ok(rotation.every((x, i) => Math.abs(x - expected[i]) < 1e-12));
console.log(rotation.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.707107","0.000000","0.000000","0.707107"]
```

### Properties and Relations

A spin turns the body about its centre of mass, so the authored origin moves on a circle. After a half turn it is at `[14, 0]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
setAngularVelocity(world, body, [Math.PI]);
step(world, 1);
const { position } = getBodyOriginPose(world, body);
assert.ok(Math.abs(position[0] - 14) < 1e-9 && Math.abs(position[1]) < 1e-9);
console.log(position.map((x) => Math.abs(x).toFixed(6)));
```
**Out[3]=**
```text
["14.000000","0.000000"]
```

### Possible Issues

`setPosition` moves the centre of mass, not the authored origin. After a move to `[0, 0]`, the origin is at `[-2, 0]`. Use `setBodyOriginPose` for the origin.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const h = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [2, 0] });
setPosition(world, body, [0, 0]);
const { position } = getBodyOriginPose(world, body);
assert.deepEqual(position, [-2, 0]);
console.log(position);
```
**Out[4]=**
```text
[-2,0]
```

A handle carries no world identity. The handle from world `a` reads the pose `[7, 7]` of the unrelated first body of world `b`.

**In[5]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'static', position: [7, 7] });
const { position } = getBodyOriginPose(b, fromA);
assert.deepEqual(position, [7, 7]);
console.log(position);
```
**Out[5]=**
```text
[7,7]
```

## See Also

See [`setBodyOriginPose`](setBodyOriginPose.md) to move the authored frame, [`getBodyMassFrame`](getBodyMassFrame.md), [`getPosition`](getPosition.md), and [`getNextBodyOriginPose`](getNextBodyOriginPose.md) for a pending target.

[`setBodyOriginPose`](setBodyOriginPose.md) · [`getBodyMassFrame`](getBodyMassFrame.md) · [`getPosition`](getPosition.md) · [`getNextBodyOriginPose`](getNextBodyOriginPose.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L73`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/mass-frame.ts#L73)

<!-- END GENERATED -->
