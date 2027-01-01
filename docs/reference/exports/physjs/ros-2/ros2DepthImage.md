[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2DepthImage

# ros2DepthImage

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:111`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L111)

**Usage**

```ts
ros2DepthImage(frameId, image)
```

`ros2DepthImage(frameId, image)` encodes a `DepthFrame` (`{ time, width, height, depth }`) into a REP 118 little-endian `32FC1` `sensor_msgs/msg/Image` `Ros2Message` with depth values in metres and `Infinity` mapped to quiet `NaN`.

## Import

```ts
import { ros2DepthImage } from '@danielsimonjr/physjs';
```

## Details

- Validates `width` and `height` as positive safe integers with `width * height <= 4194304` (`RangeError('invalid instrument resolution')`) and verifies `image.depth.length === width * height` (`RangeError('depth buffer length mismatch')`).
- Writes `height`, `width`, `encoding = '32FC1'`, `is_bigendian = 0`, `step = width * 4`, and `4 * width * height` little-endian `float32` depth bytes.
- Every pixel depth must either be `Infinity` (no return, encoded as `NaN` per REP 118) or a non-negative finite `float32`-representable number (`d >= 0 && Number.isFinite(Math.fround(d))`); negative values, `NaN`, or `float32`-overflowing finite values throw `RangeError('invalid depth')`.
- Accepts frames returned directly by `captureDepth`, and is used internally by `ros2SensorRecord` for `'depth'` packets.

### TypeScript signatures

```ts
function ros2DepthImage(frameId: string, image: DepthFrame): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2DepthImage } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a `2x2` depth frame containing both finite metre distances and an `Infinity` no-hit pixel into `sensor_msgs/msg/Image` (`32FC1`).

**In[1]:=**
```ts
const msg = ros2DepthImage('cam_depth', {
  time: 0.5,
  width: 2,
  height: 2,
  depth: new Float64Array([1.5, 2.25, Infinity, 0]),
});
assert.equal(msg.type, 'sensor_msgs/msg/Image');
assert.equal(msg.stamp, 500000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const pixelStart = msg.data.byteLength - 16;
const p0 = v.getFloat32(pixelStart, true);
const p1 = v.getFloat32(pixelStart + 4, true);
const p2 = v.getFloat32(pixelStart + 8, true);
const p3 = v.getFloat32(pixelStart + 12, true);
assert.equal(p0, 1.5);
assert.equal(p1, 2.25);
assert.equal(Number.isNaN(p2), true);
assert.equal(p3, 0);
console.log(p0, p1, Number.isNaN(p2), p3);
```
**Out[1]=**
```text
1.5 2.25 true 0
```

### Scope

Encode the output of `captureDepth` from a 3-D world containing a static wall in front of the camera.

**In[2]:=**
```ts
import { addBody, addCollider, captureDepth, createWorld } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const camBody = addBody(world, { type: 'static', position: [0, 0, 0] });
const wall = addBody(world, { type: 'static', position: [0, 0, 5] });
addCollider(world, wall, { shape: { type: 'box', halfExtents: [5, 5, 0.5] }, density: 1 });
const frame = captureDepth(world, { body: camBody }, { width: 2, height: 1, verticalFov: Math.PI / 2, far: 20 });
const msg = ros2DepthImage('camera_optical', frame);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 8;
const d0 = v.getFloat32(start, true);
assert.ok(Math.abs(d0 - 4.5) < 1e-5);
assert.equal(frame.width, 2);
assert.equal(frame.height, 1);
console.log(frame.width, frame.height, Number(d0.toFixed(3)));
```
**Out[2]=**
```text
2 1 4.5
```

### Properties and Relations

The encoded image carries `encoding = '32FC1'`, `is_bigendian = 0`, and `step = width * 4`.

**In[3]:=**
```ts
const msg = ros2DepthImage('cam', { time: 0, width: 3, height: 2, depth: new Float64Array(6).fill(1) });
const ascii = new TextDecoder().decode(msg.data);
assert.ok(ascii.includes('32FC1'));
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataLenOff = msg.data.byteLength - 24 - 4;
assert.equal(v.getUint32(dataLenOff, true), 24);
assert.equal(v.getUint32(dataLenOff - 4, true), 12);
console.log(ascii.includes('32FC1'), v.getUint32(dataLenOff - 4, true), v.getUint32(dataLenOff, true));
```
**Out[3]=**
```text
true 12 24
```

### Possible Issues

Negative depths, input `NaN` values, or buffer length mismatches throw a `RangeError`.

**In[4]:=**
```ts
let neg = false;
let nan = false;
let mismatch = false;
try {
  ros2DepthImage('cam', { time: 0, width: 1, height: 1, depth: [-0.5] });
} catch (err) {
  neg = err instanceof RangeError;
}
try {
  ros2DepthImage('cam', { time: 0, width: 1, height: 1, depth: [Number.NaN] });
} catch (err) {
  nan = err instanceof RangeError;
}
try {
  ros2DepthImage('cam', { time: 0, width: 2, height: 2, depth: [1, 2] });
} catch (err) {
  mismatch = err instanceof RangeError;
}
assert.equal(neg, true);
assert.equal(nan, true);
assert.equal(mismatch, true);
console.log(neg, nan, mismatch);
```
**Out[4]=**
```text
true true true
```

## See Also

See [`captureDepth`](../instruments-sensors/captureDepth.md), [`ros2Lidar`](ros2Lidar.md), [`ros2Radar`](ros2Radar.md), and [`ros2SensorRecord`](ros2SensorRecord.md).

[`captureDepth`](../instruments-sensors/captureDepth.md) · [`ros2Lidar`](ros2Lidar.md) · [`ros2Radar`](ros2Radar.md) · [`ros2SensorRecord`](ros2SensorRecord.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L111`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L111)

<!-- END GENERATED -->
