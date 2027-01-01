[PhysJS Reference](../../index.md) / [World](index.md) / setRotation

# setRotation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:357`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L357)

**Usage**

```ts
setRotation(world, handle, value)
```

`setRotation(world, handle, value)` sets the orientation of a body and wakes it. The value is a quaternion `[w, x, y, z]` in 3-D and `[angle]` about +z, in radians, in 2-D.

## Import

```ts
import { setRotation } from '@danielsimonjr/physjs';
```

## Details

- A 3-D quaternion is normalized. A turn by `angle` about the unit axis `u` is `[cos(angle/2), u sin(angle/2)]`.
- A positive angle follows the right-hand rule. In 2-D it turns +x toward +y.
- The body turns about its position. The position and the velocities do not change.
- The rotation is a jump. It gives no velocity to contacts.
- For a body with `massFrame: "automatic"`, the value is the orientation of the solver frame, which can differ from the authored axes. Use `setBodyOriginPose` for the authored frame.
- A zero quaternion throws a `RangeError`. A value of the wrong length or type throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function setRotation(world: World, handle: BodyHandle, value: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getRotation, setRotation, worldPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

Turn a planar body by pi/2. Its x axis then points along world y.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
setRotation(world, body, [Math.PI / 2]);
const tip = worldPoint(world, body, [1, 0]);
assert.ok(Math.abs(tip[0]) < 1e-12 && Math.abs(tip[1] - 1) < 1e-12);
console.log(tip.map((x) => Math.abs(x).toFixed(6)));
```
**Out[1]=**
```text
["0.000000","1.000000"]
```

### Scope

In 3-D, `[cos(pi/4), sin(pi/4), 0, 0]` is a turn of pi/2 about x. It moves y to z.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const half = Math.PI / 4;
setRotation(world, body, [Math.cos(half), Math.sin(half), 0, 0]);
const tip = worldPoint(world, body, [0, 1, 0]);
assert.ok(Math.abs(tip[0]) < 1e-12 && Math.abs(tip[1]) < 1e-12 && Math.abs(tip[2] - 1) < 1e-12);
console.log(tip.map((x) => Math.abs(x).toFixed(6)));
```
**Out[2]=**
```text
["0.000000","0.000000","1.000000"]
```

### Properties and Relations

The quaternion is normalized. `[3, 0, 0, 4]` becomes `[0.6, 0, 0, 0.8]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
setRotation(world, body, [3, 0, 0, 4]);
const q = getRotation(world, body);
assert.ok([0.6, 0, 0, 0.8].every((x, i) => Math.abs(q[i] - x) < 1e-12));
console.log(q.map((x) => x.toFixed(6)));
```
**Out[3]=**
```text
["0.600000","0.000000","0.000000","0.800000"]
```

### Possible Issues

In 2-D the angle that you read is in the range from -pi to pi. A turn of 3 pi / 2 reads as -pi / 2 = -1.570796, and a turn of pi reads as -pi = -3.141593.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
setRotation(world, body, [1.5 * Math.PI]);
const [angle] = getRotation(world, body);
setRotation(world, body, [Math.PI]);
const [half] = getRotation(world, body);
assert.ok(Math.abs(angle + Math.PI / 2) < 1e-12 && Math.abs(half + Math.PI) < 1e-12);
console.log(angle.toFixed(6), half.toFixed(6));
```
**Out[4]=**
```text
-1.570796 -3.141593
```

A quaternion in the order `[x, y, z, w]` gives a wrong turn without an error. The identity `[0, 0, 0, 1]` of that order is a turn of pi about z here, so x becomes -x.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
setRotation(world, body, [0, 0, 0, 1]);
const tip = worldPoint(world, body, [1, 0, 0]).map((x) => x + 0);
assert.ok(Math.abs(tip[0] + 1) < 1e-12 && Math.abs(tip[1]) < 1e-12 && Math.abs(tip[2]) < 1e-12);
console.log(tip);
```
**Out[5]=**
```text
[-1,0,0]
```

A handle carries no world identity. The handle from world `a` turns the unrelated first body of world `b` by 1 rad.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
const other = addBody(b, { type: 'static' });
setRotation(b, fromA, [1]);
const angles = [getRotation(a, fromA)[0], getRotation(b, other)[0]].map((x) => Math.round(x * 1e9) / 1e9 + 0);
assert.deepEqual(angles, [0, 1]);
console.log(angles);
```
**Out[6]=**
```text
[0,1]
```

## See Also

See [`getRotation`](getRotation.md), [`setPosition`](setPosition.md), [`setAngularVelocity`](setAngularVelocity.md) for a continuous turn, and [`setBodyOriginPose`](setBodyOriginPose.md).

[`getRotation`](getRotation.md) · [`setPosition`](setPosition.md) · [`setAngularVelocity`](setAngularVelocity.md) · [`setBodyOriginPose`](setBodyOriginPose.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L357`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L357)

<!-- END GENERATED -->
