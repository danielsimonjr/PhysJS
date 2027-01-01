[PhysJS Reference](../../index.md) / [Acquisition](index.md) / drainSensorPackets

# drainSensorPackets

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:399`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/acquisition.ts#L399)

**Usage**

```ts
drainSensorPackets(manager, id?)
```

`drainSensorPackets(manager, id?)` removes and returns all packets currently available for delivery from `manager` (or from the single stream `id`), ordered by ascending `availableTime`.

## Import

```ts
import { drainSensorPackets } from '@danielsimonjr/physjs';
```

## Details

- A packet is deliverable when `packet.availableTime <= manager.world.time + tolerance(world, lag)`. Packets with `lag > 0` whose `availableTime` is still in the future remain queued.
- When `id` is omitted, ready packets are drained from every stream in declaration order and stably sorted by ascending `availableTime`, so ties preserve stream declaration order.
- When `id` is supplied, only that stream is drained; an unknown `id` throws a `RangeError`.
- Throws a `RangeError` if `manager.world.time` is non-finite or less than `manager.time`.

### TypeScript signatures

```ts
function drainSensorPackets(manager: SensorManager, id?: string): SensorPacket[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, drainSensorPackets, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Drain ready packets from a manager and verify the queue is empty on the next drain.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 0, 50] },
]);
step(world, 0.1);
updateSensors(manager);
const first = drainSensorPackets(manager);
const second = drainSensorPackets(manager);
assert.equal(first.length, 1);
assert.equal(second.length, 0);
console.log(first.length, second.length);
```
**Out[1]=**
```text
1 0
```

### Scope

Drain a single stream by `id` while leaving other streams' packets queued.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'a', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [1, 0, 0] },
  { id: 'b', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [0, 1, 0] },
]);
step(world, 0.1);
updateSensors(manager);
const onlyA = drainSensorPackets(manager, 'a');
const rest = drainSensorPackets(manager);
assert.deepEqual(onlyA.map((p) => p.id), ['a']);
assert.deepEqual(rest.map((p) => p.id), ['b']);
console.log(onlyA[0].id, rest[0].id);
```
**Out[2]=**
```text
a b
```

### Properties and Relations

A stream with `lag = 0.1` s withholds its packet at `t = 0.1` s until `t = 0.2` s, while the `lag = 0` stream delivers at once.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const manager = createSensorManager(world, [
  { id: 'delayed', type: 'magnetometer', mount: { body }, rateHz: 10, lag: 0.1, fieldWorld: [1, 0, 0] },
  { id: 'fast', type: 'magnetometer', mount: { body }, rateHz: 10, lag: 0, fieldWorld: [0, 1, 0] },
]);
step(world, 0.1);
updateSensors(manager);
const at01 = drainSensorPackets(manager).map((p) => p.id);
step(world, 0.1);
const at02 = drainSensorPackets(manager).map((p) => p.id);
assert.deepEqual(at01, ['fast']);
assert.deepEqual(at02, ['delayed']);
console.log(at01, at02);
```
**Out[3]=**
```text
["fast"] ["delayed"]
```

### Possible Issues

Passing an unknown stream `id` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const manager = createSensorManager(world, []);
let message = '';
try {
  drainSensorPackets(manager, 'missing');
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: unknown sensor missing');
console.log(message);
```
**Out[4]=**
```text
RangeError: unknown sensor missing
```

## See Also

See [`updateSensors`](updateSensors.md) to capture packets, [`getSensorStatus`](getSensorStatus.md) to check `queued` and `ready` counts without draining, and [`createSensorManager`](createSensorManager.md).

[`updateSensors`](updateSensors.md) · [`getSensorStatus`](getSensorStatus.md) · [`createSensorManager`](createSensorManager.md) · [`snapshotSensors`](snapshotSensors.md) · [`restoreSensors`](restoreSensors.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L399`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/acquisition.ts#L399)

<!-- END GENERATED -->
