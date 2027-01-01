[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2ViperControl

# readRos2ViperControl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:151`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/rover.ts#L151)

**Usage**

```ts
readRos2ViperControl(bytes)
```

`readRos2ViperControl(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDCMotorControl` payload into `{ steering, lifting, stallTorque, noLoadSpeed }`, validating CDR alignment, wheel IDs, finite doubles, and exact payload length.

## Import

```ts
import { readRos2ViperControl } from '@danielsimonjr/physjs';
```

## Details

- Validates the XCDR1 header via `cdr(bytes)` (supporting little-endian and big-endian CDR), decodes the nested `ViperDriver` (`steering` length `0..4`, `wheelId` in `0..4`, finite `angle` and `lifting` in radians), then decodes `stallTorque: { torque, wheelId }` (`wheelId` in `0..3`) and `noLoadSpeed: { speed, wheelId }` (`wheelId` in `0..3`).
- Throws `RangeError('rover id or sequence out of range')` if `steering.length > 4`, any steering `wheelId > 4`, or either motor `wheelId > 3`.
- Throws `TypeError('nonfinite rover field')` if any `float64` value is `NaN` or infinite, and `RangeError('unexpected rover payload length')` if bytes remain after the last field (beyond declared 4-byte DDS alignment padding). A truncated buffer throws the native `DataView` out-of-bounds `RangeError` instead.

### TypeScript signatures

```ts
function readRos2ViperControl(bytes: Uint8Array): Ros2ViperControl
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ViperControl, ros2ViperControl } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `ViperDCMotorControl` payload and verify its steering, lifting, stall torque, and no-load speed fields.

**In[1]:=**
```ts
const payload = ros2ViperControl(1.0, {
  steering: [{ wheelId: 0, angle: -0.1 }, { wheelId: 1, angle: 0.1 }],
  lifting: 0.2,
  stallTorque: { wheelId: 2, torque: 280 },
  noLoadSpeed: { wheelId: 3, speed: 3.14 },
}).data;
const out = readRos2ViperControl(payload);
assert.equal(out.steering.length, 2);
assert.equal(out.lifting, 0.2);
assert.deepEqual(out.stallTorque, { torque: 280, wheelId: 2 });
assert.deepEqual(out.noLoadSpeed, { speed: 3.14, wheelId: 3 });
console.log(out.steering.length, out.lifting, out.stallTorque.torque, out.noLoadSpeed.speed);
```
**Out[1]=**
```text
2 0.2 280 3.14
```

### Scope

Supports optional DDS 4-byte alignment padding declared in encapsulation byte `bytes[3]`.

**In[2]:=**
```ts
const raw = ros2ViperControl(0, {
  steering: [],
  lifting: 0,
  stallTorque: { wheelId: 0, torque: 300 },
  noLoadSpeed: { wheelId: 0, speed: 3 },
}).data;
const pad = (4 - ((raw.byteLength - 4) % 4)) % 4;
const padded = new Uint8Array(raw.byteLength + pad);
padded.set(raw);
padded[3] = pad;
const out = readRos2ViperControl(padded);
assert.equal(out.stallTorque.torque, 300);
assert.equal(out.noLoadSpeed.speed, 3);
console.log(pad, out.stallTorque.torque, out.noLoadSpeed.speed);
```
**Out[2]=**
```text
3 300 3
```

### Properties and Relations

Re-encoding the decoded `Ros2ViperControl` with `ros2ViperControl` reproduces identical CDR bytes.

**In[3]:=**
```ts
const orig = ros2ViperControl(0.5, {
  steering: [{ wheelId: 4, angle: 0.25 }],
  lifting: -0.1,
  stallTorque: { wheelId: 1, torque: 200 },
  noLoadSpeed: { wheelId: 2, speed: 2.5 },
}).data;
const decoded = readRos2ViperControl(orig);
const reencoded = ros2ViperControl(0.5, decoded).data;
assert.equal(orig.byteLength, reencoded.byteLength);
assert.equal(orig.every((b, i) => b === reencoded[i]), true);
console.log(orig.byteLength, orig.every((b, i) => b === reencoded[i]));
```
**Out[3]=**
```text
61 true
```

### Possible Issues

Passing a shorter `ViperDriver` payload (without motor fields) is truncated for this decoder and throws a `RangeError`.

**In[4]:=**
```ts
import { ros2ViperDriver } from '@danielsimonjr/physjs';
let threw = false;
try {
  readRos2ViperControl(ros2ViperDriver(0, { steering: [], lifting: 0 }).data);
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

See [`ros2ViperControl`](ros2ViperControl.md), [`ros2ViperState`](ros2ViperState.md), and [`readRos2ViperDriver`](readRos2ViperDriver.md).

[`ros2ViperControl`](ros2ViperControl.md) · [`ros2ViperState`](ros2ViperState.md) · [`readRos2ViperDriver`](readRos2ViperDriver.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L151`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/rover.ts#L151)

<!-- END GENERATED -->
