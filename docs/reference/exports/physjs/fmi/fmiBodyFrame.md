[PhysJS Reference](../../index.md) / [FMI](index.md) / fmiBodyFrame

# fmiBodyFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:61`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/fmi/frames.ts#L61)

**Usage**

```ts
fmiBodyFrame(world, body, marker?)
```

`fmiBodyFrame(world, body, marker?)` samples the world-space moving frame (`position`, `rotation`, `linearVelocity`, `angularVelocity`) of a fixed marker on the authored body axes, or of the authored body origin when `marker` is omitted.

## Import

```ts
import { fmiBodyFrame } from '@danielsimonjr/physjs';
```

## Details

- Always returns a three-dimensional parent-space `FmiMovingFrame`: 3-component `position` (m), 4-component scalar-first unit quaternion `rotation` (`[w, x, y, z]`, `[cos(theta/2), sin(theta/2) * axis]` in radians), 3-component `linearVelocity` (m/s), and 3-component `angularVelocity` (rad/s). For 2-D worlds, `position[2] = 0`, `linearVelocity = [vx, vy, 0]`, and `angularVelocity = [0, 0, omega]` about `+z`.
- The base pose is the body's authored origin (`originPose`), so automatic mass-frame offsets are accounted for. When `marker.position` is supplied (in world dimensions: 2 components in 2-D, 3 in 3-D), it maps to world space via `pointToWorld(originPose, localMarker)`. When `marker.rotation` is supplied (`[angle]` in radians about `+z` in 2-D, or scalar-first `[w, x, y, z]` unit quaternion in 3-D), it right-multiplies the origin quaternion: `q_world = q_origin * q_marker`.
- For `'dynamic'`, `'static'`, and `'kinematic-velocity'` bodies, point velocity is computed by `velocityAtPoint(world, body, point)` (`v_com + omega x r`) and angular velocity by `getAngularVelocity`. For `'kinematic-position'` bodies, velocities come from `getKinematicMotion(world, body, point)` (reflecting the last accepted kinematic target command, or zero if none was applied).
- Validation errors: wrong `marker.position` or `marker.rotation` length throws `TypeError`; non-finite marker components throw `RangeError`; a marker rotation whose norm deviates from `1` by more than `1e-6` throws `RangeError('expected a unit FMI frame rotation')`. The returned quaternion is normalized via `quaternionNormalize` while preserving sign.

### TypeScript signatures

```ts
function fmiBodyFrame(world: World, body: BodyHandle, marker?: FmiMarker): FmiMovingFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, chronoFmiFrameValues, createWorld, fmiBodyFrame, readChronoFmiMovingFrame, setKinematicOriginTarget, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample a 3-D dynamic body's origin frame and a marker offset 1 m along `+x` rotated 180 deg (`pi` rad) about `+x`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic', mass: 2, inertia: [3, 3, 3],
  position: [1, 0, 0], rotation: [1, 0, 0, 0],
  linearVelocity: [4, 0, 0], angularVelocity: [0, 0, 2],
});
const origin = fmiBodyFrame(world, body);
const marker = fmiBodyFrame(world, body, { position: [1, 0, 0], rotation: [0, 1, 0, 0] });
assert.deepEqual(origin.position, [1, 0, 0]);
assert.deepEqual(origin.linearVelocity, [4, 0, 0]);
assert.deepEqual(marker.position, [2, 0, 0]);
assert.deepEqual(marker.rotation, [0, 1, 0, 0]);
assert.deepEqual(marker.linearVelocity, [4, 2, 0]);
console.log(JSON.stringify(marker.position), JSON.stringify(marker.linearVelocity));
```
**Out[1]=**
```text
[2,0,0] [4,2,0]
```

### Scope

In 2-D, outputs are lifted to 3-D on `z = 0`, and a `kinematic-position` body with an automatic mass frame reports its commanded sweep velocity at the authored marker.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-position', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.1 }, density: 1, offset: [0.5, 0] });
setKinematicOriginTarget(world, body, { position: [0.25, 0], rotation: [0] });
step(world, 0.25);
const frame = fmiBodyFrame(world, body, { position: [0.5, 0] });
assert.deepEqual(frame.position, [0.75, 0, 0]);
assert.deepEqual(frame.linearVelocity, [1, 0, 0]);
assert.deepEqual(frame.angularVelocity, [0, 0, 0]);
console.log(JSON.stringify(frame.position), JSON.stringify(frame.linearVelocity));
```
**Out[2]=**
```text
[0.75,0,0] [1,0,0]
```

### Properties and Relations

The sampled frame encodes via `chronoFmiFrameValues` and decodes identically via `readChronoFmiMovingFrame`, with marker velocity `v + omega x r`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic', mass: 2, inertia: [3, 3, 3],
  linearVelocity: [1, 0, 0], angularVelocity: [0, 0, 3],
});
const frame = fmiBodyFrame(world, body, { position: [2, 0, 0] });
const values = chronoFmiFrameValues('spindle', frame);
const back = readChronoFmiMovingFrame({ real: (key) => values[key] }, 'spindle');
assert.deepEqual(frame.linearVelocity, [1, 6, 0]);
assert.deepEqual(back.linearVelocity, [1, 6, 0]);
assert.deepEqual(back.angularVelocity, [0, 0, 3]);
console.log(JSON.stringify(back.linearVelocity), JSON.stringify(back.angularVelocity));
```
**Out[3]=**
```text
[1,6,0] [0,0,3]
```

### Possible Issues

A non-unit marker rotation, wrong marker position dimension, or non-finite coordinate throws immediately.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [3, 3, 3] });
const errs = [];
for (const marker of [{ rotation: [1, 1, 0, 0] }, { position: [1, 0] }, { position: [0, NaN, 0] }]) {
  try {
    fmiBodyFrame(world, body, marker);
  } catch (err) {
    errs.push(err.name);
  }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`chronoFmiFrameValues`](chronoFmiFrameValues.md) to pack the frame into FMI scalars, [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) to read it back, and [`stepFmi3World`](stepFmi3World.md) for coupled stepping with `chronoFrame` ports.

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md) · [`stepFmi3World`](stepFmi3World.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L61`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/fmi/frames.ts#L61)

<!-- END GENERATED -->
