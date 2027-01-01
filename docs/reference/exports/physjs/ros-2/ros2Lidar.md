[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Lidar

# ros2Lidar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:177`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L177)

**Usage**

```ts
ros2Lidar(frameId, scan)
```

`ros2Lidar(frameId, scan)` encodes a `ScanFrame<LidarReturn>` (`{ time, width, height, returns }`) into a `sensor_msgs/msg/PointCloud2` `Ros2Message` with four `FLOAT32` point fields (`x`, `y`, `z`, `range`, 16 bytes per point).

## Import

```ts
import { ros2Lidar } from '@danielsimonjr/physjs';
```

## Details

- Validates `width` and `height` as positive safe integers with `width * height <= 4194304` (`RangeError('invalid instrument resolution')`) and `scan.returns.length === width * height` (`RangeError('return count mismatch')`).
- Defines four `sensor_msgs/PointField` descriptors at byte offsets `0`, `4`, `8`, and `12` with `datatype = 7` (`FLOAT32`) and `count = 1`: `'x'`, `'y'`, `'z'`, and `'range'`, with `is_bigendian = 0`, `point_step = 16`, and `row_step = width * 16`.
- Missed rays (`null` / `undefined` entries in `scan.returns`) are encoded as four `NaN` floats and set `is_dense = 0` (`false`); if every return is present, `is_dense = 1` (`true`).
- Each hit must have a 3-element `point` and `float32`-finite `point` coordinates and `range` (throws `RangeError('invalid point')` or `RangeError('invalid return')` otherwise).

### TypeScript signatures

```ts
function ros2Lidar(frameId: string, scan: ScanFrame<LidarReturn>): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2Lidar } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a dense 2-point lidar scan and inspect the 16-byte `x, y, z, range` `FLOAT32` point buffer and `is_dense = 1`.

**In[1]:=**
```ts
const msg = ros2Lidar('lidar_link', {
  time: 1.0,
  width: 2,
  height: 1,
  returns: [
    { point: [3, 0, 0], range: 3 },
    { point: [0, 4, 0], range: 4 },
  ],
});
assert.equal(msg.type, 'sensor_msgs/msg/PointCloud2');
assert.equal(msg.stamp, 1000000000n);
const isDense = msg.data[msg.data.byteLength - 1];
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataStart = msg.data.byteLength - 1 - 32;
const pt0 = [0, 4, 8, 12].map((o) => v.getFloat32(dataStart + o, true));
const pt1 = [16, 20, 24, 28].map((o) => v.getFloat32(dataStart + o, true));
assert.equal(isDense, 1);
assert.deepEqual(pt0, [3, 0, 0, 3]);
assert.deepEqual(pt1, [0, 4, 0, 4]);
console.log(isDense, pt0, pt1);
```
**Out[1]=**
```text
1 [3,0,0,3] [0,4,0,4]
```

### Scope

A scan containing a `null` miss encodes four `NaN` floats for that slot and clears `is_dense` to `0`.

**In[2]:=**
```ts
const msg = ros2Lidar('lidar', {
  time: 0.5,
  width: 2,
  height: 1,
  returns: [{ point: [2, 0, 0], range: 2 }, null],
});
const isDense = msg.data[msg.data.byteLength - 1];
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const missStart = msg.data.byteLength - 1 - 16;
const missX = v.getFloat32(missStart, true);
const missRange = v.getFloat32(missStart + 12, true);
assert.equal(isDense, 0);
assert.equal(Number.isNaN(missX), true);
assert.equal(Number.isNaN(missRange), true);
console.log(isDense, Number.isNaN(missX), Number.isNaN(missRange));
```
**Out[2]=**
```text
0 true true
```

### Properties and Relations

Encodes `scanLidar` output directly from a 3-D world and writes `point_step = 16`.

**In[3]:=**
```ts
import { addBody, addCollider, createWorld, scanLidar } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const sensor = addBody(world, { type: 'static', position: [0, 0, 0] });
const target = addBody(world, { type: 'static', position: [0, 0, 6] });
addCollider(world, target, { shape: { type: 'box', halfExtents: [5, 5, 0.5] }, density: 1 });
const scan = scanLidar(world, { body: sensor }, { azimuths: [-0.1, 0.1], maxRange: 20 });
const msg = ros2Lidar('lidar', scan);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataLenOff = msg.data.byteLength - 1 - 32 - 4;
assert.equal(v.getUint32(dataLenOff, true), 32);
assert.equal(v.getUint32(dataLenOff - 8, true), 16);
console.log(v.getUint32(dataLenOff - 8, true), v.getUint32(dataLenOff, true));
```
**Out[3]=**
```text
16 32
```

### Possible Issues

A mismatch between `returns.length` and `width * height`, or a non-3-element `point`, throws a `RangeError`.

**In[4]:=**
```ts
let mismatch = false;
let badPoint = false;
try {
  ros2Lidar('lidar', { time: 0, width: 2, height: 2, returns: [null] });
} catch (err) {
  mismatch = err instanceof RangeError;
}
try {
  ros2Lidar('lidar', { time: 0, width: 1, height: 1, returns: [{ point: [1, 2], range: 2 }] });
} catch (err) {
  badPoint = err instanceof RangeError;
}
assert.equal(mismatch, true);
assert.equal(badPoint, true);
console.log(mismatch, badPoint);
```
**Out[4]=**
```text
true true
```

## See Also

See [`scanLidar`](../instruments-sensors/scanLidar.md), [`ros2Radar`](ros2Radar.md), [`ros2DepthImage`](ros2DepthImage.md), and [`ros2SensorRecord`](ros2SensorRecord.md).

[`scanLidar`](../instruments-sensors/scanLidar.md) · [`ros2Radar`](ros2Radar.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2SensorRecord`](ros2SensorRecord.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L177`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L177)

<!-- END GENERATED -->
