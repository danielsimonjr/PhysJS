[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / scanLidar

# scanLidar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:236`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L236)

**Usage**

```ts
scanLidar(world, mount, options)
```

`scanLidar(world, mount, options)` casts a grid of 3-D rays from `mount` along `(azimuth, elevation)` directions in instrument axes and returns a row-major `ScanFrame<LidarReturn>`.

## Import

```ts
import { scanLidar } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`), and `mount` uses the instrument convention `+Z` forward, `+Y` up, `+X` right with `[w, x, y, z]` mount rotation (half-angle convention).
- `options` requires `azimuths` (radians from `+Z` toward `+X`, columns) and positive finite `maxRange` (m), with optional `elevations` (radians above XZ in `[-pi/2, pi/2]`, rows, default `[0]`), `minRange` (m, default `0`, `0 <= minRange <= maxRange`), and `groups` (`{ membership, filter }` uint32 masks). Total rays `width * height` must be in `[1, 4194304]`.
- Each beam direction in instrument axes is `[cos(e) * sin(a), sin(e), cos(e) * cos(a)]`. Returns are stored row-major by elevation then azimuth.
- Colliders attached to `mount.body`, sensor colliders (`sensor: true`), and inactive colliders are ignored. Ties at equal distance are resolved by ascending collider handle.
- A hit closer than `minRange` still occludes the beam and yields `undefined` rather than returning a farther surface behind it. Each valid `LidarReturn` contains `{ body, collider, range, point, normal }` with `point` and `normal` in instrument axes.

### TypeScript signatures

```ts
function scanLidar(world: World, mount: InstrumentMount, options: ScanOptions): ScanFrame<LidarReturn>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, scanLidar } from '@danielsimonjr/physjs';
```

### Basic Examples

Cast a single forward lidar ray along `+Z` at a sphere centred at `[0, 0, 5]` with radius 1 m (expected range 4 m).

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
const target = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanLidar(world, { body: host }, { azimuths: [0], maxRange: 20 });
const hit = frame.returns[0];
assert.equal(frame.width, 1);
assert.equal(frame.height, 1);
assert.ok(Math.abs(hit.range - 4) < 1e-12);
assert.ok(Math.abs(hit.normal[2] + 1) < 1e-12);
assert.ok(Math.abs(hit.normal[0]) < 1e-12 && Math.abs(hit.normal[1]) < 1e-12);
assert.ok(Math.hypot(hit.point[0], hit.point[1], hit.point[2] - 4) < 1e-12);
console.log(hit.range, hit.point, hit.normal);
```
**Out[1]=**
```text
4 [0,0,4] [0,0,-1]
```

### Scope

Scan three azimuths (`-pi/2`, `0`, `+pi/2` rad) where only the `+pi/2` (`+X`) ray intersects a sphere at `[6, 0, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
const target = addBody(world, { type: 'static', position: [6, 0, 0] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanLidar(world, { body: host }, { azimuths: [-Math.PI / 2, 0, Math.PI / 2], maxRange: 10 });
const ranges = frame.returns.map((r) => (r ? Number(r.range.toFixed(2)) : null));
assert.deepEqual(ranges, [null, null, 5]);
console.log(ranges);
```
**Out[2]=**
```text
[null,null,5]
```

### Properties and Relations

An occluder inside the blind zone (`range < minRange`) blocks a farther target and produces `undefined`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
const nearObj = addBody(world, { type: 'static', position: [0, 0, 2] });
const farObj = addBody(world, { type: 'static', position: [0, 0, 8] });
addCollider(world, nearObj, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
addCollider(world, farObj, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const frame = scanLidar(world, { body: host }, { azimuths: [0], minRange: 3, maxRange: 15 });
assert.equal(frame.returns[0], undefined);
console.log(frame.returns[0]);
```
**Out[3]=**
```text
undefined
```

### Possible Issues

An elevation outside `[-pi/2, pi/2]` or `minRange > maxRange` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const host = addBody(world, { type: 'static' });
let e1 = '';
try {
  scanLidar(world, { body: host }, { azimuths: [0], elevations: [2], maxRange: 10 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  scanLidar(world, { body: host }, { azimuths: [0], minRange: 12, maxRange: 10 });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: Elevation outside [-π/2, π/2]');
assert.equal(e2, 'RangeError: minRange exceeds maxRange');
console.log(e1);
console.log(e2);
```
**Out[4]=**
```text
RangeError: Elevation outside [-π/2, π/2]
RangeError: minRange exceeds maxRange
```

## See Also

See [`scanRadar`](scanRadar.md) for Doppler velocity returns, [`captureDepth`](captureDepth.md) for pinhole depth images, and [`instrumentPose`](instrumentPose.md).

[`scanRadar`](scanRadar.md) · [`captureDepth`](captureDepth.md) · [`instrumentPose`](instrumentPose.md) · [`createSensorManager`](../acquisition/createSensorManager.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L236`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/instruments.ts#L236)

<!-- END GENERATED -->
