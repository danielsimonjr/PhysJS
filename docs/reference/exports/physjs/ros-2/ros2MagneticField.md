[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2MagneticField

# ros2MagneticField

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:77`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L77)

**Usage**

```ts
ros2MagneticField(frameId, sample)
```

`ros2MagneticField(frameId, sample)` encodes a 3-component magnetic field measurement (`{ time, magneticField }`, in tesla) into a `sensor_msgs/msg/MagneticField` `Ros2Message` stamped with `frameId` and `sample.time`.

## Import

```ts
import { ros2MagneticField } from '@danielsimonjr/physjs';
```

## Details

- Writes `sample.magneticField` as three little-endian `float64` values `[bx, by, bz]` followed by nine zero `float64` `magnetic_field_covariance` entries (representing unknown covariance in ROS 2).
- Accepts samples returned directly by `readMagnetometer` or `readGeomagneticField`, or any object with `{ time, magneticField }` where `magneticField` is a 3-element finite `ArrayLike<number>`.
- Validates `frameId` (non-empty, no leading `'/'`, no whitespace), `sample.time` (finite, non-negative, `seconds <= 0x7fffffff`), and `magneticField` (length `3`, finite elements), throwing a `RangeError` on any violation.
- Used internally by `ros2SensorRecord` when encoding `'magnetometer'` packets.

### TypeScript signatures

```ts
function ros2MagneticField(frameId: string, sample: { readonly time: number; readonly magneticField: ArrayLike<number>; }): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, readMagnetometer, ros2MagneticField } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a magnetometer sample on a 3-D body and encode it as a `sensor_msgs/msg/MagneticField` message.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const sample = readMagnetometer(world, { body }, [2e-5, 0, -4e-5]);
const msg = ros2MagneticField('mag_link', sample);
assert.equal(msg.type, 'sensor_msgs/msg/MagneticField');
assert.equal(msg.stamp, 0n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 12 * 8;
const field = [0, 1, 2].map((i) => v.getFloat64(start + i * 8, true));
assert.deepEqual(field, [2e-5, 0, -4e-5]);
console.log(msg.type, field);
```
**Out[1]=**
```text
sensor_msgs/msg/MagneticField [0.00002,0,-0.00004]
```

### Scope

Encode a synthetic reading with a `Float64Array` field vector and verify all 9 covariance entries are `0`.

**In[2]:=**
```ts
const msg = ros2MagneticField('mag', {
  time: 3.25,
  magneticField: new Float64Array([1.5e-5, -0.5e-5, -4.2e-5]),
});
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 12 * 8;
const cov = Array.from({ length: 9 }, (_, i) => v.getFloat64(start + (3 + i) * 8, true));
assert.equal(msg.stamp, 3250000000n);
assert.equal(cov.every((x) => x === 0), true);
assert.equal(v.getFloat64(start, true), 1.5e-5);
console.log(msg.stamp, cov.length, v.getFloat64(start, true));
```
**Out[2]=**
```text
3250000000n 9 0.000015
```

### Properties and Relations

The encoded message packages cleanly with `encodeRos2Mcap` using the built-in `sensor_msgs/msg/MagneticField` schema.

**In[3]:=**
```ts
import { encodeRos2Mcap } from '@danielsimonjr/physjs';
const msg = ros2MagneticField('mag', { time: 1, magneticField: [0, 2e-5, -4e-5] });
const mcap = encodeRos2Mcap([{ topic: '/imu/mag', message: msg }]);
assert.ok(mcap.byteLength > msg.data.byteLength);
assert.equal(msg.stamp, 1000000000n);
console.log(mcap.byteLength > msg.data.byteLength, msg.stamp);
```
**Out[3]=**
```text
true 1000000000n
```

### Possible Issues

Passing a non-3-element `magneticField` array or an empty `frameId` throws a `RangeError`.

**In[4]:=**
```ts
let badVec = false;
let badFrame = false;
try {
  ros2MagneticField('mag', { time: 0, magneticField: [1e-5, 2e-5] });
} catch (err) {
  badVec = err instanceof RangeError;
}
try {
  ros2MagneticField('', { time: 0, magneticField: [0, 0, 0] });
} catch (err) {
  badFrame = err instanceof RangeError;
}
assert.equal(badVec, true);
assert.equal(badFrame, true);
console.log(badVec, badFrame);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readMagnetometer`](../navigation-geomagnetics/readMagnetometer.md), [`readGeomagneticField`](../navigation-geomagnetics/readGeomagneticField.md), [`ros2SensorRecord`](ros2SensorRecord.md), and [`ros2Imu`](ros2Imu.md).

[`readMagnetometer`](../navigation-geomagnetics/readMagnetometer.md) · [`readGeomagneticField`](../navigation-geomagnetics/readGeomagneticField.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`ros2Imu`](ros2Imu.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L77`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L77)

<!-- END GENERATED -->
