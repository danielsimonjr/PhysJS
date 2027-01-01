[PhysJS Reference](../../index.md) / [Acquisition](index.md) / getSensorStatus

# getSensorStatus

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:411`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L411)

**Usage**

```ts
getSensorStatus(manager, id)
```

`getSensorStatus(manager, id)` returns acquisition counters and the next scheduled deadline for stream `id` in `manager` without modifying the stream queue.

## Import

```ts
import { getSensorStatus } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ captured, missed, dropped, queued, ready, nextTime }`.
- `captured` is `sequence - missed`, the total number of readings captured by the stream so far. `missed` counts skipped deadlines when simulation time jumped over multiple periods between `updateSensors` calls. `dropped` counts captured packets evicted from the front of the queue because `capacity` was full.
- `queued` is the total number of packets currently held in the stream's queue (including packets still delayed by `lag`), and `ready` is the count of queued packets whose `availableTime <= world.time + tolerance`.
- `nextTime` is `manager.epoch + (sequence + 1) / rateHz`, the next scheduled acquisition deadline in simulation seconds.
- Throws a `RangeError` if `id` is not registered in `manager` or if `manager.world.time` moved backwards below `manager.time`.

### TypeScript signatures

```ts
function getSensorStatus(manager: SensorManager, id: string): { captured: number; missed: number; dropped: number; queued: number; ready: number; nextTime: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, getSensorStatus, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect status after capturing one 10 Hz reading at `t = 0.1` s.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 0, 50] },
]);
step(world, 0.1);
updateSensors(manager);
const s = getSensorStatus(manager, 'mag');
assert.equal(s.captured, 1);
assert.equal(s.missed, 0);
assert.equal(s.dropped, 0);
assert.equal(s.queued, 1);
assert.equal(s.ready, 1);
assert.ok(Math.abs(s.nextTime - 0.2) < 1e-12);
console.log(s.captured, s.queued, s.ready, s.nextTime.toFixed(1));
```
**Out[1]=**
```text
1 1 1 0.2
```

### Scope

Observe `queued = 1` and `ready = 0` when a captured packet is still delayed by `lag = 0.2` s.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount: { body }, rateHz: 10, lag: 0.2 },
]);
step(world, 0.1);
updateSensors(manager);
const s = getSensorStatus(manager, 'imu');
assert.equal(s.queued, 1);
assert.equal(s.ready, 0);
console.log(s.queued, s.ready);
```
**Out[2]=**
```text
1 0
```

### Properties and Relations

Calling `getSensorStatus` does not drain or alter the queue.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [1, 0, 0] },
]);
step(world, 0.1);
updateSensors(manager);
const s1 = getSensorStatus(manager, 'mag');
const s2 = getSensorStatus(manager, 'mag');
assert.deepEqual(s1, s2);
assert.equal(s2.queued, 1);
console.log(s1.queued, s2.queued);
```
**Out[3]=**
```text
1 1
```

### Possible Issues

Querying an unregistered sensor ID throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const manager = createSensorManager(world, []);
let message = '';
try {
  getSensorStatus(manager, 'nope');
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: unknown sensor nope');
console.log(message);
```
**Out[4]=**
```text
RangeError: unknown sensor nope
```

## See Also

See [`updateSensors`](updateSensors.md) to advance acquisition, [`drainSensorPackets`](drainSensorPackets.md) to consume ready packets, and [`createSensorManager`](createSensorManager.md).

[`updateSensors`](updateSensors.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`createSensorManager`](createSensorManager.md) · [`snapshotSensors`](snapshotSensors.md) · [`restoreSensors`](restoreSensors.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L411`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/acquisition.ts#L411)

<!-- END GENERATED -->
