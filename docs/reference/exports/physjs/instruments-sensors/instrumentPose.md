[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / instrumentPose

# instrumentPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/instruments.ts#L58)

**Usage**

```ts
instrumentPose(world, mount)
```

`instrumentPose(world, mount)` computes the world-frame pose of an instrument mounted on `mount.body` in a 3-D world by composing the body's current pose with the fixed local mount offset and rotation.

## Import

```ts
import { instrumentPose } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`); otherwise a `RangeError` is thrown.
- `mount` accepts `{ body, offset?, rotation? }`. `offset` is a 3-vector in body coordinates (m, default `[0, 0, 0]`) and `rotation` is a `[w, x, y, z]` unit quaternion rotating instrument axes (`+Z` forward, `+Y` up, `+X` right) into body axes (default `[1, 0, 0, 0]`, half-angle convention). Unknown fields throw a `TypeError`.
- The world position is `pointToWorld(bodyPose, offset)` and the world orientation is `quaternionMultiply(bodyPose.rotation, local.rotation)` (`[w, x, y, z]`), returned as a `Pose` (`{ position, rotation, inverse, matrix }`).
- Throws a `RangeError` if `mount.body` is not a live body handle in `world`, or if `offset` or `rotation` contains non-finite numbers, and a `TypeError` for a wrong type or length. `rotation` is normalized; a zero-length quaternion also throws.

### TypeScript signatures

```ts
function instrumentPose(world: World, mount: InstrumentMount): Pose
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, instrumentPose } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute the world pose of an instrument offset 1 m along body `+X` on a translated body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [2, 3, 4] });
const pose = instrumentPose(world, { body, offset: [1, 0, 0] });
assert.deepEqual(pose.position, [3, 3, 4]);
assert.deepEqual(pose.rotation, [1, 0, 0, 0]);
console.log(pose.position, pose.rotation);
```
**Out[1]=**
```text
[3,3,4] [1,0,0,0]
```

### Scope

Compose a `+pi/2` rad body yaw about `+Y` (`[cos(pi/4), 0, sin(pi/4), 0]`) with a local offset `[0, 0, 2]` (rotates `+Z` to `+X`).

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const q = [Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4), 0];
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 1, 0], rotation: q });
const pose = instrumentPose(world, { body, offset: [0, 0, 2] });
assert.ok(Math.abs(pose.position[0] - 2) < 1e-12);
assert.ok(Math.abs(pose.position[1] - 1) < 1e-12);
assert.ok(Math.abs(pose.position[2]) < 1e-12);
console.log(pose.position.map((v) => Number(v.toFixed(4))));
```
**Out[2]=**
```text
[2,1,0]
```

### Properties and Relations

Composing two `+pi/2` rad rotations about `+Z` (body and mount) yields a `+pi` rad rotation `[0, 0, 0, 1]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const q90 = [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)];
const body = addBody(world, { type: 'dynamic', mass: 1, rotation: q90 });
const pose = instrumentPose(world, { body, rotation: q90 });
assert.ok(Math.abs(pose.rotation[0]) < 1e-12);
assert.ok(Math.abs(pose.rotation[1]) < 1e-12 && Math.abs(pose.rotation[2]) < 1e-12);
assert.ok(Math.abs(pose.rotation[3] - 1) < 1e-12);
console.log(pose.rotation.map((v) => Number(v.toFixed(4))));
```
**Out[3]=**
```text
[0,0,0,1]
```

### Possible Issues

Calling `instrumentPose` on a 2-D world throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
let message = '';
try {
  instrumentPose(world, { body });
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: Instruments require a 3D world');
console.log(message);
```
**Out[4]=**
```text
RangeError: Instruments require a 3D world
```

## See Also

See [`createImu`](createImu.md), [`scanLidar`](scanLidar.md), [`scanRadar`](scanRadar.md), [`captureDepth`](captureDepth.md), [`readGnss`](../navigation-geomagnetics/readGnss.md), and [`readMagnetometer`](../navigation-geomagnetics/readMagnetometer.md) for instruments that use `InstrumentMount`.

[`createImu`](createImu.md) · [`scanLidar`](scanLidar.md) · [`scanRadar`](scanRadar.md) · [`captureDepth`](captureDepth.md) · [`readGnss`](../navigation-geomagnetics/readGnss.md) · [`readMagnetometer`](../navigation-geomagnetics/readMagnetometer.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/instruments.ts#L58)

<!-- END GENERATED -->
