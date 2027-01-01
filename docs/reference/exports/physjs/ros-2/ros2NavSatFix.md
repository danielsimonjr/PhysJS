[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2NavSatFix

# ros2NavSatFix

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:88`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L88)

**Usage**

```ts
ros2NavSatFix(frameId, sample)
```

`ros2NavSatFix(frameId, sample)` encodes a WGS84 geodetic position sample (`{ time, latitude, longitude, altitude }` with latitude/longitude in degrees and altitude in metres) into a `sensor_msgs/msg/NavSatFix` `Ros2Message`.

## Import

```ts
import { ros2NavSatFix } from '@danielsimonjr/physjs';
```

## Details

- Validates `Math.abs(sample.latitude) <= 90` and `Math.abs(sample.longitude) <= 180` (throwing `RangeError('invalid WGS84 coordinates')` otherwise) as well as finite `latitude`, `longitude`, and `altitude` values.
- Sets `status.status = 0` (`STATUS_FIX`), `status.service = 1` (`SERVICE_GPS`), 9 zero `float64` `position_covariance` entries, and `position_covariance_type = 0` (`COVARIANCE_TYPE_UNKNOWN`).
- Accepts samples returned directly by `readGnss`, and is dispatched internally by `ros2SensorRecord` for `'gnss'` packets.
- Also validates `frameId` (non-empty, no leading `'/'` or whitespace) and `sample.time`, throwing a `RangeError` if invalid.

### TypeScript signatures

```ts
function ros2NavSatFix(frameId: string, sample: { readonly time: number; readonly latitude: number; readonly longitude: number; readonly altitude: number; }): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, readGnss, ros2NavSatFix } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a GNSS reading into `sensor_msgs/msg/NavSatFix` and verify `latitude`, `longitude`, `altitude`, and `COVARIANCE_TYPE_UNKNOWN`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [0, 0, 0] });
const sample = readGnss(world, { body }, { latitude: 37.7749, longitude: -122.4194, altitude: 15 });
const msg = ros2NavSatFix('gps_link', sample);
assert.equal(msg.type, 'sensor_msgs/msg/NavSatFix');
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const covType = msg.data[msg.data.byteLength - 1];
const latOff = msg.data.byteLength - 1 - 12 * 8;
const lat = v.getFloat64(latOff, true);
const lon = v.getFloat64(latOff + 8, true);
const alt = v.getFloat64(latOff + 16, true);
assert.equal(covType, 0);
assert.ok(Math.abs(lat - 37.7749) < 1e-9);
assert.ok(Math.abs(lon - -122.4194) < 1e-9);
assert.ok(Math.abs(alt - 15) < 1e-9);
console.log(Number(lat.toFixed(4)), Number(lon.toFixed(4)), Number(alt.toFixed(2)), covType);
```
**Out[1]=**
```text
37.7749 -122.4194 15 0
```

### Scope

Encode boundary WGS84 coordinates (`latitude = -90`, `longitude = 180`, negative ellipsoid altitude) and verify `STATUS_FIX` (`0`) and `SERVICE_GPS` (`1`).

**In[2]:=**
```ts
const msg = ros2NavSatFix('gnss', { time: 4, latitude: -90, longitude: 180, altitude: -12.5 });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const latOff = msg.data.byteLength - 1 - 12 * 8;
assert.equal(msg.stamp, 4000000000n);
assert.equal(v.getFloat64(latOff, true), -90);
assert.equal(v.getFloat64(latOff + 8, true), 180);
assert.equal(v.getFloat64(latOff + 16, true), -12.5);
// status (int8) and service (uint16) follow the header and frame ID "gnss".
assert.equal(v.getInt8(21), 0);
assert.equal(v.getUint16(22, true), 1);
console.log(msg.stamp, v.getFloat64(latOff, true), v.getFloat64(latOff + 8, true), v.getFloat64(latOff + 16, true));
```
**Out[2]=**
```text
4000000000n -90 180 -12.5
```

### Properties and Relations

All nine `position_covariance` entries are zero and `position_covariance_type` is `0` (`COVARIANCE_TYPE_UNKNOWN`).

**In[3]:=**
```ts
const msg = ros2NavSatFix('gps', { time: 0, latitude: 0, longitude: 0, altitude: 0 });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const covOff = msg.data.byteLength - 1 - 9 * 8;
const cov = Array.from({ length: 9 }, (_, i) => v.getFloat64(covOff + i * 8, true));
const covType = msg.data[msg.data.byteLength - 1];
assert.equal(cov.every((x) => x === 0), true);
assert.equal(covType, 0);
console.log(cov.length, covType);
```
**Out[3]=**
```text
9 0
```

### Possible Issues

Latitudes outside `[-90, 90]` degrees or longitudes outside `[-180, 180]` degrees throw a `RangeError`.

**In[4]:=**
```ts
let badLat = false;
let badLon = false;
try {
  ros2NavSatFix('gps', { time: 0, latitude: 91, longitude: 0, altitude: 0 });
} catch (err) {
  badLat = err instanceof RangeError;
}
try {
  ros2NavSatFix('gps', { time: 0, latitude: 0, longitude: -181, altitude: 0 });
} catch (err) {
  badLon = err instanceof RangeError;
}
assert.equal(badLat, true);
assert.equal(badLon, true);
console.log(badLat, badLon);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readGnss`](../navigation-geomagnetics/readGnss.md), [`enuToGeodetic`](../navigation-geomagnetics/enuToGeodetic.md), [`ros2SensorRecord`](ros2SensorRecord.md), and [`ros2MagneticField`](ros2MagneticField.md).

[`readGnss`](../navigation-geomagnetics/readGnss.md) · [`enuToGeodetic`](../navigation-geomagnetics/enuToGeodetic.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`ros2MagneticField`](ros2MagneticField.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L88`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L88)

<!-- END GENERATED -->
