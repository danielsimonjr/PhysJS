[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2SensorRecord

# ros2SensorRecord

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/mcap.ts#L123)

**Usage**

```ts
ros2SensorRecord(packet, topic, frameId)
```

`ros2SensorRecord(packet, topic, frameId)` converts a `SensorPacket` emitted by `createSensorManager` into a `Ros2Record` (`{ topic, message, received }`) that preserves both the sensor acquisition timestamp (`message.stamp`) and the delayed delivery timestamp (`received: packet.availableTime`).

## Import

```ts
import { ros2SensorRecord } from '@danielsimonjr/physjs';
```

## Details

- Dispatches `packet.type` to the matching ROS 2 encoder: `'imu'` -> `ros2Imu`, `'gnss'` -> `ros2NavSatFix`, `'magnetometer'` -> `ros2MagneticField`, `'depth'` -> `ros2DepthImage`, `'lidar'` -> `ros2Lidar`, and `'radar'` -> `ros2Radar`.
- Sets `received` to `packet.availableTime` (in seconds), so passing the record to `streamRos2Mcap` or `encodeRos2Mcap` writes `log_time = availableTime` while keeping `publish_time = sample.time` even when packets are drained in batches.
- Does not call `validateRos2Topic(topic)` eagerly; topic validation happens when the record is consumed by `streamRos2Mcap` or `encodeRos2Mcap`. `createRos2Bridge` `publish` does not validate the name; it throws `TypeError` for a topic or type that was not declared.
- Propagates any validation errors from the underlying encoder (such as invalid `frameId`, out-of-range WGS84 coordinates, or non-finite sample values).

### TypeScript signatures

```ts
function ros2SensorRecord(packet: SensorPacket, topic: string, frameId: string): Ros2Record
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createSensorManager, createWorld, drainSensorPackets, encodeRos2Mcap, ros2SensorRecord, step, updateSensors } from '@danielsimonjr/physjs';
```

### Basic Examples

Convert a delayed IMU `SensorPacket` from `createSensorManager` into a `Ros2Record` preserving acquisition vs. delivery timestamps.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, -9.81] });
const body = addBody(world, { type: 'static' });
const mgr = createSensorManager(world, [
  { id: 'imu0', type: 'imu', mount: { body }, rateHz: 100, lag: 0.02 },
]);
step(world, 0.01);
updateSensors(mgr);
step(world, 0.02);
const packets = drainSensorPackets(mgr);
assert.equal(packets.length, 1);
const rec = ros2SensorRecord(packets[0], '/imu/data', 'imu_link');
assert.equal(rec.topic, '/imu/data');
assert.equal(rec.message.type, 'sensor_msgs/msg/Imu');
assert.equal(rec.message.stamp, 10000000n);
assert.ok(Math.abs(rec.received - 0.03) < 1e-12);
console.log(rec.message.type, rec.message.stamp, Number(rec.received.toFixed(2)));
```
**Out[1]=**
```text
sensor_msgs/msg/Imu 10000000n 0.03
```

### Scope

Convert heterogeneous sensor packets (magnetometer and GNSS) into ROS 2 records and encode them into a single MCAP file.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const mgr = createSensorManager(world, [
  { id: 'mag', type: 'magnetometer', mount: { body }, rateHz: 10, fieldWorld: [2e-5, 0, -4e-5] },
  { id: 'gps', type: 'gnss', mount: { body }, rateHz: 10, reference: { latitude: 30, longitude: -97, altitude: 100 } },
]);
step(world, 0.1);
updateSensors(mgr);
const packets = drainSensorPackets(mgr);
const records = packets.map((p) => ros2SensorRecord(p, '/' + p.id, p.id + '_link'));
const types = records.map((r) => r.message.type);
const mcap = encodeRos2Mcap(records);
assert.deepEqual(types, ['sensor_msgs/msg/MagneticField', 'sensor_msgs/msg/NavSatFix']);
assert.ok(mcap.byteLength > 100);
console.log(types, mcap.byteLength > 100);
```
**Out[2]=**
```text
["sensor_msgs/msg/MagneticField","sensor_msgs/msg/NavSatFix"] true
```

### Properties and Relations

For a zero-latency sensor packet, `rec.received * 1e9` equals `Number(rec.message.stamp)`.

**In[3]:=**
```ts
const packet = {
  id: 'm1',
  type: 'magnetometer',
  captureTime: 0.5,
  availableTime: 0.5,
  sample: { time: 0.5, magneticField: [0, 2e-5, -4e-5] },
};
const rec = ros2SensorRecord(packet, '/mag', 'mag_frame');
assert.equal(rec.received, 0.5);
assert.equal(rec.message.stamp, 500000000n);
console.log(rec.received, rec.message.stamp);
```
**Out[3]=**
```text
0.5 500000000n
```

### Possible Issues

Passing an invalid `frameId` throws immediately inside the underlying encoder, while an invalid `topic` is caught when passed to `encodeRos2Mcap`.

**In[4]:=**
```ts
const packet = {
  id: 'm1',
  type: 'magnetometer',
  captureTime: 0,
  availableTime: 0,
  sample: { time: 0, magneticField: [0, 0, 0] },
};
let badFrame = false;
let badTopic = false;
try {
  ros2SensorRecord(packet, '/mag', '/leading_slash');
} catch (err) {
  badFrame = err instanceof RangeError;
}
const rec = ros2SensorRecord(packet, 'relative_topic', 'mag_link');
try {
  encodeRos2Mcap([rec]);
} catch (err) {
  badTopic = err instanceof RangeError;
}
assert.equal(badFrame, true);
assert.equal(badTopic, true);
console.log(badFrame, badTopic);
```
**Out[4]=**
```text
true true
```

## See Also

See [`createSensorManager`](../acquisition/createSensorManager.md), [`drainSensorPackets`](../acquisition/drainSensorPackets.md), [`encodeRos2Mcap`](encodeRos2Mcap.md), and [`streamRos2Mcap`](streamRos2Mcap.md).

[`createSensorManager`](../acquisition/createSensorManager.md) · [`drainSensorPackets`](../acquisition/drainSensorPackets.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md) · [`streamRos2Mcap`](streamRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/mcap.ts#L123)

<!-- END GENERATED -->
