[PhysJS Reference](../../index.md) / [Acquisition](index.md) / createSensorManager

# createSensorManager

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:201`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/acquisition.ts#L201)

**Usage**

```ts
createSensorManager(world, descriptors)
```

`createSensorManager(world, descriptors)` validates and copies a list of 3-D sensor stream descriptors and returns a `SensorManager` anchored at `world.time` without advancing the physics world.

## Import

```ts
import { createSensorManager } from '@danielsimonjr/physjs';
```

## Details

- `world` must be a 3-D world (`world.dims === 3`), else a `RangeError` is thrown. `descriptors` must be an array, else a `TypeError` is thrown.
- Each descriptor requires a unique non-empty `id`, a `mount` (`{ body, offset?, rotation? }` where `offset` is in body metres and `rotation` is a `[w, x, y, z]` quaternion (normalized by the engine) from instrument to body coordinates, default `[1, 0, 0, 0]`, half-angle convention), a positive finite `rateHz` (Hz), and a supported `type` (`'imu'`, `'gnss'`, `'magnetometer'`, `'lidar'`, `'radar'`, or `'depth'`).
- Optional timing controls are `lag` (delay in simulation seconds, finite `>= 0`, default `0`), `capacity` (safe integer `>= 1`, default `16`), and `seed` (unsigned 32-bit safe integer, default 1-based stream index `i + 1`).
- Unknown descriptor fields, unknown sensor types, or a non-number `rateHz` or `lag` throw a `TypeError`. Duplicate/blank IDs, non-positive or unresolvable `rateHz`, invalid `lag`/`capacity`/`seed`, or invalid body handles throw a `RangeError`.
- All descriptor arrays and typed arrays are copied into plain arrays at creation time so later mutations by the caller do not affect acquisition.
- The first scheduled deadline for each stream is `epoch + 1 / rateHz` where `epoch = world.time`; no packet is captured on creation.

### TypeScript signatures

```ts
function createSensorManager(world: World, descriptors: readonly SensorDescriptor[]): SensorManager
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, getSensorStatus } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a sensor manager with a 10 Hz IMU mounted on a dynamic body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu0', type: 'imu', mount: { body }, rateHz: 10 },
]);
const status = getSensorStatus(manager, 'imu0');
assert.equal(manager.epoch, 0);
assert.equal(manager.streams.size, 1);
assert.ok(Math.abs(status.nextTime - 0.1) < 1e-12);
console.log(manager.streams.size, status.nextTime.toFixed(1));
```
**Out[1]=**
```text
1 0.1
```

### Scope

Register multiple sensor streams with custom `lag`, `capacity`, `seed`, and a rotated `[w, x, y, z]` mount.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const q = [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)];
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body, offset: [0, 0.2, 0], rotation: q }, rateHz: 20, lag: 0.05, capacity: 4, seed: 42 },
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 5, fieldWorld: [0, 0, 50] },
]);
const magNext = getSensorStatus(manager, 'mag').nextTime;
assert.equal(manager.streams.size, 2);
assert.ok(Math.abs(magNext - 0.2) < 1e-12);
console.log(manager.streams.size, magNext.toFixed(1));
```
**Out[2]=**
```text
2 0.2
```

### Properties and Relations

Mutating an input vector after creation does not alter the manager's stored descriptor.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const field = [10, 0, 0];
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: field },
]);
field[0] = 999;
const stored = manager.streams.get('mag').descriptor.fieldWorld;
assert.deepEqual(stored, [10, 0, 0]);
console.log(stored);
```
**Out[3]=**
```text
[10,0,0]
```

### Possible Issues

Creating a sensor manager on a 2-D world or with duplicate stream IDs throws a `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(w3, { type: 'dynamic', mass: 1 });
let e1 = '';
try {
  createSensorManager(w2, []);
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  createSensorManager(w3, [
    { id: 'a', type: 'imu', mount: { body: b3 }, rateHz: 10 },
    { id: 'a', type: 'imu', mount: { body: b3 }, rateHz: 10 },
  ]);
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: sensors require a 3D world');
assert.equal(e2, 'RangeError: expected a unique sensor id');
console.log(e1);
console.log(e2);
```
**Out[4]=**
```text
RangeError: sensors require a 3D world
RangeError: expected a unique sensor id
```

## See Also

See [`updateSensors`](updateSensors.md) to capture due readings, [`drainSensorPackets`](drainSensorPackets.md) to consume ready packets, [`getSensorStatus`](getSensorStatus.md) to inspect stream counts, and [`snapshotSensors`](snapshotSensors.md) / [`restoreSensors`](restoreSensors.md) to checkpoint acquisition state.

[`updateSensors`](updateSensors.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`snapshotSensors`](snapshotSensors.md) · [`restoreSensors`](restoreSensors.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L201`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/acquisition.ts#L201)

<!-- END GENERATED -->
