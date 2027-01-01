[PhysJS Reference](../../index.md) / [Acquisition](index.md) / snapshotSensors

# snapshotSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:436`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L436)

**Usage**

```ts
snapshotSensors(manager)
```

`snapshotSensors(manager)` serializes the acquisition clock, stream descriptors, IMU difference state, noise drift, pending packet queues, and drop counts into a binary `ArrayBuffer` checkpoint.

## Import

```ts
import { snapshotSensors } from '@danielsimonjr/physjs';
```

## Details

- The encoded envelope records `magic: 'PHYSJS-SENSORS'`, `version: 1`, `epoch`, `time`, `worldChecksum` (from `checksum(manager.world)`), and per-stream `descriptor`, `history`, `queue`, and `dropped` state.
- The physics world itself is not embedded; save the matching world separately with `snapshot(world)` so `restoreSensors` can verify `worldChecksum` on reload.
- Throws a `RangeError` if `manager.world.time` is non-finite or earlier than `manager.time`.
- Does not drain or mutate `manager`.

### TypeScript signatures

```ts
function snapshotSensors(manager: SensorManager): ArrayBuffer
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, drainSensorPackets, restore, restoreSensors, snapshot, snapshotSensors, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Snapshot a sensor manager with a queued packet into an `ArrayBuffer`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 0, 50] },
]);
step(world, 0.1);
updateSensors(manager);
const buf = snapshotSensors(manager);
assert.equal(buf instanceof ArrayBuffer, true);
assert.ok(buf.byteLength > 0);
console.log(buf instanceof ArrayBuffer, buf.byteLength > 0);
```
**Out[1]=**
```text
true true
```

### Scope

Checkpoint a world and a sensor manager that has random-walk noise and an in-transit delayed packet, then receive that packet from the restored pair.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 10, lag: 0.1, accelerometerNoise: { randomWalk: 0.1 }, seed: 7 },
]);
step(world, 0.1);
updateSensors(manager);
const wSnap = snapshot(world);
const sSnap = snapshotSensors(manager);
const w2 = createWorld({ dims: 3, gravity: [0, -10, 0] });
restore(w2, wSnap);
const m2 = restoreSensors(w2, sSnap);
step(w2, 0.1);
const packets = drainSensorPackets(m2);
assert.equal(packets.length, 1);
assert.equal(packets[0].sequence, 1);
console.log(packets.length, packets[0].sequence);
```
**Out[2]=**
```text
1 1
```

### Properties and Relations

Repeated calls to `snapshotSensors` at the same state produce byte-identical buffers.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [1, 2, 3] },
]);
const a = new Uint8Array(snapshotSensors(manager));
const b = new Uint8Array(snapshotSensors(manager));
const equal = a.length === b.length && a.every((v, i) => v === b[i]);
assert.equal(equal, true);
console.log(equal);
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling `snapshotSensors` when `world.time` has moved backwards below `manager.time` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [1, 0, 0] },
]);
step(world, 0.1);
updateSensors(manager);
world.time = 0;
let message = '';
try {
  snapshotSensors(manager);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: world time moved backwards, restore the sensor checkpoint');
console.log(message);
```
**Out[4]=**
```text
RangeError: world time moved backwards, restore the sensor checkpoint
```

## See Also

See [`restoreSensors`](restoreSensors.md) to reload the checkpoint against a matching world, [`snapshot`](../world/snapshot.md) to save the physics world, and [`checksum`](../world/checksum.md).

[`restoreSensors`](restoreSensors.md) · [`snapshot`](../world/snapshot.md) · [`checksum`](../world/checksum.md) · [`createSensorManager`](createSensorManager.md) · [`updateSensors`](updateSensors.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L436`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L436)

<!-- END GENERATED -->
