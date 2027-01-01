[PhysJS Reference](../../index.md) / [Acquisition](index.md) / updateSensors

# updateSensors

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:347`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/acquisition.ts#L347)

**Usage**

```ts
updateSensors(manager)
```

`updateSensors(manager)` evaluates all streams in `manager` at the current `manager.world.time`, captures at most one latest due packet per stream, commits all streams atomically, and returns the number of streams that captured a packet.

## Import

```ts
import { updateSensors } from '@danielsimonjr/physjs';
```

## Details

- Throws a `RangeError` if `manager.world.time` is non-finite or earlier than `manager.time` (for example after restoring an older world snapshot without calling `restoreSensors`), or if a mounted body handle is no longer live in `manager.world`.
- For each stream, the due deadline index is `floor((world.time - epoch + tolerance) * rateHz)`. If `sequence <= lastSequence`, the stream is skipped.
- When simulation time advances past multiple deadlines between calls, `updateSensors` captures only the latest due reading at the current world pose (never backfilling unseen poses) and adds `sequence - lastSequence - 1` to the stream's `missed` count.
- Each captured `SensorPacket` records `{ id, type, sample, sequence, scheduledTime, availableTime }`, where `scheduledTime = epoch + sequence / rateHz` and `availableTime = world.time + lag`. If `lag > 0` is too small to distinguish `availableTime` from `world.time`, a `RangeError` is thrown.
- All due streams are captured before any stream history or queue is mutated. If a stream's queue is already at `capacity` (default `16`), the oldest queued packet is shifted off and `dropped` is incremented by `1`.
- `manager.time` is updated to `world.time` on success, and the return value is the count of captured packets (`0` to `manager.streams.size`).

### TypeScript signatures

```ts
function updateSensors(manager: SensorManager): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, drainSensorPackets, getSensorStatus, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a 3-D world by 0.1 s and update a 10 Hz IMU stream to capture 1 packet.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 10 },
]);
step(world, 0.1);
const count = updateSensors(manager);
const packets = drainSensorPackets(manager);
assert.equal(count, 1);
assert.equal(packets.length, 1);
assert.equal(packets[0].sequence, 1);
console.log(count, packets[0].sequence);
```
**Out[1]=**
```text
1 1
```

### Scope

Advancing past 3 deadlines before calling `updateSensors` captures 1 reading at sequence 3 and records 2 missed deadlines.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 0, 50] },
]);
step(world, 0.3);
const count = updateSensors(manager);
const status = getSensorStatus(manager, 'mag');
assert.equal(count, 1);
assert.equal(status.captured, 1);
assert.equal(status.missed, 2);
console.log(count, status.captured, status.missed);
```
**Out[2]=**
```text
1 1 2
```

### Properties and Relations

Exceeding a stream's `capacity` evicts the oldest queued packet and increments `dropped`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, capacity: 2, fieldWorld: [1, 0, 0] },
]);
for (let i = 0; i < 3; i++) {
  step(world, 0.1);
  updateSensors(manager);
}
const status = getSensorStatus(manager, 'mag');
const seqs = drainSensorPackets(manager).map((p) => p.sequence);
assert.equal(status.dropped, 1);
assert.deepEqual(seqs, [2, 3]);
console.log(status.dropped, seqs);
```
**Out[3]=**
```text
1 [2,3]
```

### Possible Issues

Calling `updateSensors` after `world.time` moves backwards throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [1, 0, 0] },
]);
step(world, 0.2);
updateSensors(manager);
world.time = 0.05;
let message = '';
try {
  updateSensors(manager);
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

See [`createSensorManager`](createSensorManager.md) to register streams, [`drainSensorPackets`](drainSensorPackets.md) to retrieve ready packets, and [`getSensorStatus`](getSensorStatus.md) to inspect missed and dropped counts.

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`snapshotSensors`](snapshotSensors.md) · [`restoreSensors`](restoreSensors.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L347`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/acquisition.ts#L347)

<!-- END GENERATED -->
