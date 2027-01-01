[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / captureDepth

# captureDepth

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:289`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L289)

**Usage**

```ts
captureDepth(world, mount, options)
```

`captureDepth(world, mount, options)` renders an ideal pinhole optical-axis depth image from `mount` in a 3-D world and returns `{ time, width, height, depth, colliders }`.

## Import

```ts
import { captureDepth } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`). The camera looks along instrument `+Z` with `+Y` up and `+X` image right, using `[w, x, y, z]` mount rotation (half-angle convention).
- `options` requires integer `width >= 1`, `height >= 1` (`width * height <= 4194304`), `verticalFov` in `(0, pi)` radians, and positive `far` (m), with optional `near` (`0 <= near < far`, default `0`) and `groups` (`{ membership, filter }` uint32 masks). Invalid frustum parameters throw a `RangeError`.
- Pixels are square with pitch `2 * tan(verticalFov / 2) / height`, centred principal point, and row-major top-left-first indexing (`row = 0` is top, `col = 0` is left).
- `depth` is a `Float64Array` storing optical-axis distance `hit.range * z` (metres along `+Z`, not Euclidean ray length), and `colliders` is a `Float64Array` of hit collider handles. Missed pixels or pixels closer than `near` store `Infinity` in `depth` and `-1` in `colliders`.
- Colliders on `mount.body`, sensor colliders, and inactive colliders are ignored; an occluder closer than `near` still blocks pixels behind it.

### TypeScript signatures

```ts
function captureDepth(world: World, mount: InstrumentMount, options: DepthOptions): DepthFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, captureDepth, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Capture a 1x1 depth pixel looking at a box centred at `[0, 0, 5]` with half-extents `[5, 5, 1]` m (front face at `z = 4` m).

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const cam = addBody(world, { type: 'static' });
const wall = addBody(world, { type: 'static', position: [0, 0, 5] });
const col = addCollider(world, wall, { shape: { type: 'box', halfExtents: [5, 5, 1] }, density: 1 });
const frame = captureDepth(world, { body: cam }, { width: 1, height: 1, verticalFov: Math.PI / 2, far: 20 });
assert.ok(Math.abs(frame.depth[0] - 4) < 1e-12);
assert.equal(frame.colliders[0], col);
console.log(frame.depth[0], frame.colliders[0]);
```
**Out[1]=**
```text
4 1
```

### Scope

Verify that a flat plane perpendicular to `+Z` at `z = 4` m produces constant optical-axis depth `4` across every pixel of a 3x2 image.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const cam = addBody(world, { type: 'static' });
const wall = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, wall, { shape: { type: 'box', halfExtents: [20, 20, 1] }, density: 1 });
const frame = captureDepth(world, { body: cam }, { width: 3, height: 2, verticalFov: Math.PI / 2, far: 20 });
const allFour = Array.from(frame.depth).every((d) => Math.abs(d - 4) < 1e-12);
assert.equal(frame.depth.length, 6);
assert.equal(allFour, true);
console.log(frame.depth.length, allFour);
```
**Out[2]=**
```text
6 true
```

### Properties and Relations

Empty sky pixels record `Infinity` depth and collider `-1`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const cam = addBody(world, { type: 'static' });
const frame = captureDepth(world, { body: cam }, { width: 2, height: 1, verticalFov: Math.PI / 3, near: 0.5, far: 10 });
assert.equal(frame.depth[0], Infinity);
assert.equal(frame.colliders[0], -1);
console.log(frame.depth[0], frame.colliders[0]);
```
**Out[3]=**
```text
Infinity -1
```

### Possible Issues

A `verticalFov >= pi` or `near >= far` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const cam = addBody(world, { type: 'static' });
let e1 = '';
try {
  captureDepth(world, { body: cam }, { width: 2, height: 2, verticalFov: Math.PI, far: 10 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  captureDepth(world, { body: cam }, { width: 2, height: 2, verticalFov: 1, near: 10, far: 10 });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: Invalid pinhole frustum');
assert.equal(e2, 'RangeError: Invalid pinhole frustum');
console.log(e1);
```
**Out[4]=**
```text
RangeError: Invalid pinhole frustum
```

## See Also

See [`scanLidar`](scanLidar.md) and [`scanRadar`](scanRadar.md) for angular ray scans, [`instrumentPose`](instrumentPose.md), and [`createSensorManager`](../acquisition/createSensorManager.md).

[`scanLidar`](scanLidar.md) · [`scanRadar`](scanRadar.md) · [`instrumentPose`](instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L289`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L289)

<!-- END GENERATED -->
