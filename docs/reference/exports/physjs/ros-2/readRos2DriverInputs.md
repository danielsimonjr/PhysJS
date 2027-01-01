[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2DriverInputs

# readRos2DriverInputs

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:108`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/chrono.ts#L108)

**Usage**

```ts
readRos2DriverInputs(data)
```

`readRos2DriverInputs(data)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/DriverInputs` payload `data` into `{ frameId, stamp, steering, throttle, braking, clutch }`, supporting both little-endian and big-endian CDR headers and signed ROS `int32` seconds.

## Import

```ts
import { readRos2DriverInputs } from '@danielsimonjr/physjs';
```

## Details

- Validates the XCDR1 encapsulation via `cdr(data)`, then requires `data.length >= 17`, `data[2] === 0`, and `data[3] === 0`. It verifies `nsec < 1e9`, a NUL-terminated UTF-8 `frameId` (the encoded length is non-zero, so an empty `frameId` is valid) with no interior NUL bytes, and exact payload length `start + 32` where `start = 4 + 8 * Math.ceil((12 + n) / 8)` (8-byte alignment of `float64` relative to byte offset `4`); throws a `TypeError` for malformed framing or UTF-8.
- Decodes `stamp` as a signed `bigint` in nanoseconds: `BigInt(view.getInt32(4, le)) * 1000000000n + BigInt(nsec)`.
- Validates the four decoded `float64` controls with the same range rules as `ros2DriverInputs` (`steering` in `[-1, 1]`, `throttle`/`braking`/`clutch` in `[0, 1]`, finite), throwing a `RangeError` if out of range.
- Respects `data.byteOffset` and `data.byteLength` when reading subarray views.

### TypeScript signatures

```ts
function readRos2DriverInputs(data: Uint8Array): { steering: number; throttle: number; braking: number; clutch: number; frameId: string; stamp: bigint; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2DriverInputs, ros2DriverInputs } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `chrono_ros_interfaces/msg/DriverInputs` payload produced by `ros2DriverInputs`.

**In[1]:=**
```ts
const payload = ros2DriverInputs(3.25, { steering: 0.5, throttle: 0.7, braking: 0, clutch: 0.2 }, 'cab').data;
const out = readRos2DriverInputs(payload);
assert.equal(out.frameId, 'cab');
assert.equal(out.stamp, 3250000000n);
assert.equal(out.steering, 0.5);
assert.equal(out.throttle, 0.7);
assert.equal(out.braking, 0);
assert.equal(out.clutch, 0.2);
console.log(out.frameId, out.stamp, out.steering, out.throttle);
```
**Out[1]=**
```text
cab 3250000000n 0.5 0.7
```

### Scope

Decodes a longer `frameId` from a subarray view with a non-zero `byteOffset`.

**In[2]:=**
```ts
const raw = ros2DriverInputs(1, { steering: -0.5, throttle: 0.25, braking: 0.75, clutch: 0 }, 'a_longer_frame_id').data;
const buf = new Uint8Array(raw.byteLength + 9);
buf.set(raw, 5);
const decoded = readRos2DriverInputs(buf.subarray(5, 5 + raw.byteLength));
assert.equal(decoded.frameId, 'a_longer_frame_id');
assert.equal(decoded.steering, -0.5);
assert.equal(decoded.braking, 0.75);
console.log(decoded.frameId, decoded.steering, decoded.braking);
```
**Out[2]=**
```text
a_longer_frame_id -0.5 0.75
```

### Properties and Relations

`readRos2DriverInputs` preserves the signed `int32` seconds stamp, including negative timestamps constructed in raw CDR.

**In[3]:=**
```ts
const copy = new Uint8Array(ros2DriverInputs(0, { steering: 0, throttle: 0, braking: 0, clutch: 0 }).data);
new DataView(copy.buffer).setInt32(4, -2, true);
const decoded = readRos2DriverInputs(copy);
assert.equal(decoded.stamp, -2000000000n);
console.log(decoded.stamp);
```
**Out[3]=**
```text
-2000000000n
```

### Possible Issues

Truncated buffers throw a `TypeError`, while out-of-range control values inside a valid frame throw a `RangeError`.

**In[4]:=**
```ts
let truncated = false;
let badControl = false;
try {
  readRos2DriverInputs(new Uint8Array([0, 1, 0, 0, 0, 0, 0, 0]));
} catch (err) {
  truncated = err instanceof TypeError;
}
const copy = new Uint8Array(ros2DriverInputs(0, { steering: 0, throttle: 0, braking: 0, clutch: 0 }).data);
new DataView(copy.buffer).setFloat64(copy.byteLength - 32, 2.5, true);
try {
  readRos2DriverInputs(copy);
} catch (err) {
  badControl = err instanceof RangeError;
}
assert.equal(truncated, true);
assert.equal(badControl, true);
console.log(truncated, badControl);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2DriverInputs`](ros2DriverInputs.md) to encode driver commands and [`ros2VehicleInput`](ros2VehicleInput.md) to convert them into PhysJS `VehicleInput`.

[`ros2DriverInputs`](ros2DriverInputs.md) · [`ros2VehicleInput`](ros2VehicleInput.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L108`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/chrono.ts#L108)

<!-- END GENERATED -->
