[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Radar

# ros2Radar

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:181`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/messages.ts#L181)

**Usage**

```ts
ros2Radar(frameId, scan)
```

`ros2Radar(frameId, scan)` encodes a `ScanFrame<RadarReturn>` (`{ time, width, height, returns }`) into a `sensor_msgs/msg/PointCloud2` `Ros2Message` with six `FLOAT32` point fields (`x`, `y`, `z`, `range`, `radial_velocity`, `doppler_hz`, 24 bytes per point).

## Import

```ts
import { ros2Radar } from '@danielsimonjr/physjs';
```

## Details

- Validates `width` and `height` as positive safe integers with `width * height <= 4194304` and `scan.returns.length === width * height` (`RangeError` otherwise).
- Declares six `sensor_msgs/PointField` entries at byte offsets `0, 4, 8, 12, 16, 20` (`datatype = 7` / `FLOAT32`, `count = 1`): `'x'`, `'y'`, `'z'`, `'range'`, `'radial_velocity'`, and `'doppler_hz'`, with `is_bigendian = 0`, `point_step = 24`, and `row_step = width * 24`.
- Missed rays (`null` / `undefined`) write six `NaN` floats and set `is_dense = 0`; when every slot has a hit, `is_dense = 1`.
- Each present hit must have a 3-element `point` and `float32`-finite `point`, `range`, `radialVelocity`, and `dopplerHz` values, throwing `RangeError` otherwise.

### TypeScript signatures

```ts
function ros2Radar(frameId: string, scan: ScanFrame<RadarReturn>): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2Radar } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a dense 1-return radar scan and verify all six `FLOAT32` fields (`x, y, z, range, radial_velocity, doppler_hz`).

**In[1]:=**
```ts
const msg = ros2Radar('radar_front', {
  time: 2.0,
  width: 1,
  height: 1,
  returns: [{ point: [10, 0, 0], range: 10, radialVelocity: -2.5, dopplerHz: 1280 }],
});
assert.equal(msg.type, 'sensor_msgs/msg/PointCloud2');
assert.equal(msg.stamp, 2000000000n);
const isDense = msg.data[msg.data.byteLength - 1];
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 1 - 24;
const fields = [0, 4, 8, 12, 16, 20].map((o) => v.getFloat32(start + o, true));
assert.equal(isDense, 1);
assert.deepEqual(fields, [10, 0, 0, 10, -2.5, 1280]);
console.log(isDense, fields);
```
**Out[1]=**
```text
1 [10,0,0,10,-2.5,1280]
```

### Scope

A radar frame containing a missed slot writes `NaN` across all six fields for that point and sets `is_dense = 0`.

**In[2]:=**
```ts
const msg = ros2Radar('radar', {
  time: 0.25,
  width: 2,
  height: 1,
  returns: [null, { point: [5, 1, 0], range: 5, radialVelocity: 0, dopplerHz: 0 }],
});
const isDense = msg.data[msg.data.byteLength - 1];
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 1 - 48;
const missDoppler = v.getFloat32(start + 20, true);
const hitX = v.getFloat32(start + 24, true);
assert.equal(isDense, 0);
assert.equal(Number.isNaN(missDoppler), true);
assert.equal(hitX, 5);
console.log(isDense, Number.isNaN(missDoppler), hitX);
```
**Out[2]=**
```text
0 true 5
```

### Properties and Relations

Encodes `scanRadar` output with `point_step = 24` bytes (8 bytes wider than `ros2Lidar`'s `point_step = 16`).

**In[3]:=**
```ts
import { addBody, addCollider, createWorld, scanRadar } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mount = addBody(world, { type: 'static', position: [0, 0, 0] });
const target = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 8], linearVelocity: [0, 0, -4] });
addCollider(world, target, { shape: { type: 'box', halfExtents: [4, 4, 0.5] }, density: 1 });
const scan = scanRadar(world, { body: mount }, { azimuths: [0], maxRange: 30, carrierHz: 77e9 });
const msg = ros2Radar('radar', scan);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataLenOff = msg.data.byteLength - 1 - 24 - 4;
assert.equal(v.getUint32(dataLenOff, true), 24);
assert.equal(v.getUint32(dataLenOff - 8, true), 24);
console.log(v.getUint32(dataLenOff - 8, true), v.getUint32(dataLenOff, true));
```
**Out[3]=**
```text
24 24
```

### Possible Issues

A non-finite `dopplerHz` on a hit throws a `RangeError`.

**In[4]:=**
```ts
let threw = false;
try {
  ros2Radar('radar', {
    time: 0,
    width: 1,
    height: 1,
    returns: [{ point: [5, 0, 0], range: 5, radialVelocity: 0, dopplerHz: Number.NaN }],
  });
} catch (err) {
  threw = err instanceof RangeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`scanRadar`](../instruments-sensors/scanRadar.md), [`ros2Lidar`](ros2Lidar.md), [`ros2DepthImage`](ros2DepthImage.md), and [`ros2SensorRecord`](ros2SensorRecord.md).

[`scanRadar`](../instruments-sensors/scanRadar.md) · [`ros2Lidar`](ros2Lidar.md) · [`ros2DepthImage`](ros2DepthImage.md) · [`ros2SensorRecord`](ros2SensorRecord.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L181`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/messages.ts#L181)

<!-- END GENERATED -->
