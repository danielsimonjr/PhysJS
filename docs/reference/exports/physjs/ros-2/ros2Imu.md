[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Imu

# ros2Imu

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L63)

**Usage**

```ts
ros2Imu(frameId, sample)
```

`ros2Imu(frameId, sample)` encodes an `ImuSample` (`{ time, interval, accelerometer, gyroscope }`; `interval` is not encoded) into a `sensor_msgs/msg/Imu` `Ros2Message` stamped with `frameId` and `sample.time`, setting identity orientation `[0, 0, 0, 1]` and `orientation_covariance[0] = -1` to signal that no orientation estimate is produced.

## Import

```ts
import { ros2Imu } from '@danielsimonjr/physjs';
```

## Details

- Encodes the ROS 2 `geometry_msgs/Quaternion` orientation as `[x, y, z, w] = [0, 0, 0, 1]` (identity quaternion in ROS `[x, y, z, w]` order) with `orientation_covariance = [-1, 0, 0, 0, 0, 0, 0, 0, 0]`, which marks the orientation as unavailable.
- Writes `sample.gyroscope` (3-component angular rate in rad/s) followed by 9 zero `float64` covariance entries, then `sample.accelerometer` (3-component specific force in m/s^2) followed by 9 zero `float64` covariance entries.
- Requires a valid non-empty ROS `frameId` without leading `'/'` or whitespace, a valid non-negative finite `sample.time`, and 3-element finite `gyroscope` and `accelerometer` vectors; otherwise throws a `RangeError`.
- Used internally by `ros2SensorRecord` when encoding `'imu'` packets from `createSensorManager`.

### TypeScript signatures

```ts
function ros2Imu(frameId: string, sample: ImuSample): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createImu, createWorld, readImu, ros2Imu, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a strapdown IMU on a stationary 3-D body under gravity and encode it as a `sensor_msgs/msg/Imu` message.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, -9.81] });
const body = addBody(world, { type: 'static' });
const imu = createImu(world, { body });
step(world, 0.01);
const sample = readImu(imu);
const msg = ros2Imu('imu_link', sample);
assert.equal(msg.type, 'sensor_msgs/msg/Imu');
assert.equal(msg.stamp, 10000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const payloadStart = msg.data.byteLength - 37 * 8;
const quat = [0, 1, 2, 3].map((i) => v.getFloat64(payloadStart + i * 8, true));
const orientCov0 = v.getFloat64(payloadStart + 4 * 8, true);
const az = v.getFloat64(payloadStart + (4 + 9 + 3 + 9 + 2) * 8, true);
assert.deepEqual(quat, [0, 0, 0, 1]);
assert.equal(orientCov0, -1);
assert.ok(Math.abs(az - 9.81) < 1e-12);
console.log(quat, orientCov0, Number(az.toFixed(2)));
```
**Out[1]=**
```text
[0,0,0,1] -1 9.81
```

### Scope

Encode a synthetic `ImuSample` directly and verify both `angular_velocity` (rad/s) and `linear_acceleration` (m/s^2) components.

**In[2]:=**
```ts
const msg = ros2Imu('imu_0', {
  time: 2.5,
  gyroscope: [0.1, -0.2, 0.3],
  accelerometer: [0, 0, 9.81],
});
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 37 * 8;
const gyro = [0, 1, 2].map((i) => v.getFloat64(start + (13 + i) * 8, true));
const acc = [0, 1, 2].map((i) => v.getFloat64(start + (25 + i) * 8, true));
assert.equal(msg.stamp, 2500000000n);
assert.deepEqual(gyro, [0.1, -0.2, 0.3]);
assert.deepEqual(acc, [0, 0, 9.81]);
console.log(msg.stamp, gyro, acc);
```
**Out[2]=**
```text
2500000000n [0.1,-0.2,0.3] [0,0,9.81]
```

### Properties and Relations

Every non-orientation covariance entry (all 8 remaining orientation slots, 9 gyroscope slots, and 9 accelerometer slots) is `0`.

**In[3]:=**
```ts
const msg = ros2Imu('imu', { time: 0, gyroscope: [0, 0, 0], accelerometer: [0, 0, 0] });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 37 * 8;
const vals = Array.from({ length: 37 }, (_, i) => v.getFloat64(start + i * 8, true));
const nonZero = vals.filter((x) => x !== 0);
assert.deepEqual(nonZero, [1, -1]);
console.log(nonZero);
```
**Out[3]=**
```text
[1,-1]
```

### Possible Issues

Passing a leading slash in `frameId` or a 2-component `gyroscope` vector throws a `RangeError`.

**In[4]:=**
```ts
let badFrame = false;
let badVec = false;
try {
  ros2Imu('/imu_link', { time: 0, gyroscope: [0, 0, 0], accelerometer: [0, 0, 0] });
} catch (err) {
  badFrame = err instanceof RangeError;
}
try {
  ros2Imu('imu_link', { time: 0, gyroscope: [0, 0], accelerometer: [0, 0, 0] });
} catch (err) {
  badVec = err instanceof RangeError;
}
assert.equal(badFrame, true);
assert.equal(badVec, true);
console.log(badFrame, badVec);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readImu`](../instruments-sensors/readImu.md), [`createImu`](../instruments-sensors/createImu.md), [`ros2SensorRecord`](ros2SensorRecord.md), and [`ros2MagneticField`](ros2MagneticField.md).

[`readImu`](../instruments-sensors/readImu.md) · [`createImu`](../instruments-sensors/createImu.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`ros2MagneticField`](ros2MagneticField.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L63)

<!-- END GENERATED -->
