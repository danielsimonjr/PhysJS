[PhysJS Reference](../../index.md) / [Acquisition](index.md) / restoreSensors

# restoreSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:522`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L522)

**Usage**

```ts
restoreSensors(world, data)
```

`restoreSensors(world, data)` decodes a binary checkpoint from `snapshotSensors` (`ArrayBuffer` or `Uint8Array`), validates its checksum and packet history against `world`, and returns a restored `SensorManager`.

## Import

```ts
import { restoreSensors } from '@danielsimonjr/physjs';
```

## Details

- Verifies `magic === 'PHYSJS-SENSORS'`, `version === 1`, `saved.worldChecksum === checksum(world)`, and `0 <= saved.epoch <= saved.time <= world.time`. A mismatched world or inconsistent history throws a `RangeError`. `data` must be a trusted local checkpoint: a damaged one can also fail with another error type, such as a `TypeError` from descriptor validation.
- Re-validates every stream descriptor via `createSensorManager` (including 3-D world check, body handle liveness, and mount configuration) and checks stream histories, drift vectors, IMU previous velocity/spin, and queued packet payloads and timestamps.
- Restores the saved `epoch`, `time`, histories, queues, and `dropped` counts onto the returned `SensorManager`, so subsequent `updateSensors` and `drainSensorPackets` calls continue deterministically from the checkpoint.
- Because `worldChecksum` is computed by `checksum(world)`, stepping or mutating physical state in `world` before calling `restoreSensors` causes a `RangeError`.

### TypeScript signatures

```ts
function restoreSensors(world: World, data: ArrayBuffer | Uint8Array): SensorManager
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, drainSensorPackets, getSensorStatus, restore, restoreSensors, snapshot, snapshotSensors, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Round-trip a world and its sensor manager through `snapshot` / `snapshotSensors` and `restore` / `restoreSensors`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 0, 50] },
]);
step(world, 0.1);
updateSensors(manager);
const wBuf = snapshot(world);
const sBuf = snapshotSensors(manager);
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
restore(w2, wBuf);
const m2 = restoreSensors(w2, sBuf);
const status = getSensorStatus(m2, 'mag');
assert.equal(status.captured, 1);
assert.equal(status.queued, 1);
console.log(status.captured, status.queued);
```
**Out[1]=**
```text
1 1
```

### Scope

`restoreSensors` accepts a `Uint8Array` view as well as an `ArrayBuffer`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 20 },
]);
const bytes = new Uint8Array(snapshotSensors(manager));
const restored = restoreSensors(world, bytes);
assert.equal(restored.streams.size, 1);
assert.equal(restored.epoch, 0);
console.log(restored.streams.size, restored.epoch);
```
**Out[2]=**
```text
1 0
```

### Properties and Relations

A restored manager produces identical subsequent noisy readings to the original branch because seed, sequence, and Brownian drift are preserved.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 10, accelerometerNoise: { standardDeviation: 0.2, randomWalk: 0.05 }, seed: 9 },
]);
step(world, 0.1);
updateSensors(manager);
drainSensorPackets(manager);
const w2 = createWorld({ dims: 3, gravity: [0, -10, 0] });
restore(w2, snapshot(world));
const m2 = restoreSensors(w2, snapshotSensors(manager));
step(world, 0.1);
updateSensors(manager);
step(w2, 0.1);
updateSensors(m2);
const a = drainSensorPackets(manager)[0].sample.accelerometer;
const b = drainSensorPackets(m2)[0].sample.accelerometer;
assert.deepEqual(a, b);
console.log(a.length, a.every((v, i) => v === b[i]));
```
**Out[3]=**
```text
3 true
```

### Possible Issues

Restoring a sensor checkpoint against a world whose state no longer matches its checksum throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 10 },
]);
const sBuf = snapshotSensors(manager);
step(world, 0.1);
let message = '';
try {
  restoreSensors(world, sBuf);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: invalid or mismatched sensor checkpoint');
console.log(message);
```
**Out[4]=**
```text
RangeError: invalid or mismatched sensor checkpoint
```

## See Also

See [`snapshotSensors`](snapshotSensors.md) to create a checkpoint, [`restore`](../world/restore.md) to restore the matching world, and [`createSensorManager`](createSensorManager.md).

[`snapshotSensors`](snapshotSensors.md) · [`restore`](../world/restore.md) · [`createSensorManager`](createSensorManager.md) · [`updateSensors`](updateSensors.md) · [`drainSensorPackets`](drainSensorPackets.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L522`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L522)

<!-- END GENERATED -->
