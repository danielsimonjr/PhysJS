[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2ViperDriver

# readRos2ViperDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L144)

**Usage**

```ts
readRos2ViperDriver(bytes)
```

`readRos2ViperDriver(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDriver` payload into `{ steering, lifting }`, validating sequence bounds, wheel IDs, finite float values, and exact payload length (including optional 4-byte DDS padding).

## Import

```ts
import { readRos2ViperDriver } from '@danielsimonjr/physjs';
```

## Details

- Validates the 4-byte XCDR1 header via `cdr(bytes)` (supporting both little-endian `bytes[1] === 1` and big-endian `bytes[1] === 0`), reads `steering.length <= 4`, each `{ angle, wheelId }` with `wheelId` in `0..4` and finite `angle` (radians), and finite `lifting` (radians).
- Checks exact payload consumption via `reader.finish()`: always requires `bytes[2] === 0` and `bytes[3] <= 3`, and allows an exact match or declared DDS alignment padding (payload length divisible by 4); throws `RangeError('unexpected rover payload length')` on trailing bytes. A truncated buffer throws the native `DataView` out-of-bounds `RangeError` instead.
- Throws `RangeError('rover id or sequence out of range')` for out-of-range sequence lengths or wheel IDs, and `TypeError('nonfinite rover field')` for `NaN` or infinite doubles.

### TypeScript signatures

```ts
function readRos2ViperDriver(bytes: Uint8Array): Ros2ViperDriver
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ViperDriver, ros2ViperDriver } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `ViperDriver` CDR payload into `{ steering, lifting }`.

**In[1]:=**
```ts
const payload = ros2ViperDriver(0.5, { steering: [{ wheelId: 4, angle: 0.25 }], lifting: -0.05 }).data;
const cmd = readRos2ViperDriver(payload);
assert.deepEqual(cmd, { steering: [{ angle: 0.25, wheelId: 4 }], lifting: -0.05 });
console.log(cmd);
```
**Out[1]=**
```text
{"steering":[{"angle":0.25,"wheelId":4}],"lifting":-0.05}
```

### Scope

Decodes subarray views with non-zero `byteOffset` and empty steering sequences.

**In[2]:=**
```ts
const raw = ros2ViperDriver(0, { steering: [], lifting: 0.4 }).data;
const padded = new Uint8Array(raw.byteLength + 10);
padded.set(raw, 6);
const cmd = readRos2ViperDriver(padded.subarray(6, 6 + raw.byteLength));
assert.deepEqual(cmd, { steering: [], lifting: 0.4 });
console.log(cmd.steering.length, cmd.lifting);
```
**Out[2]=**
```text
0 0.4
```

### Properties and Relations

Preserves exact order and values of all four steering wheel entries (`wheelId = 0..3`).

**In[3]:=**
```ts
const entries = [
  { wheelId: 0, angle: 0.12 },
  { wheelId: 1, angle: -0.12 },
  { wheelId: 2, angle: 0.05 },
  { wheelId: 3, angle: -0.05 },
];
const cmd = readRos2ViperDriver(ros2ViperDriver(1, { steering: entries, lifting: 0.3 }).data);
assert.deepEqual(cmd.steering.map((e) => e.wheelId), [0, 1, 2, 3]);
assert.deepEqual(cmd.steering.map((e) => e.angle), [0.12, -0.12, 0.05, -0.05]);
assert.equal(cmd.lifting, 0.3);
console.log(cmd.steering.map((e) => e.wheelId), cmd.lifting);
```
**Out[3]=**
```text
[0,1,2,3] 0.3
```

### Possible Issues

A `NaN` `lifting` value throws `TypeError`, while trailing unconsumed bytes throw `RangeError`.

**In[4]:=**
```ts
const base = ros2ViperDriver(0, { steering: [], lifting: 0 }).data;
const withNan = new Uint8Array(base);
new DataView(withNan.buffer).setFloat64(withNan.byteLength - 8, Number.NaN, true);
let nanErr = false;
let extraErr = false;
try {
  readRos2ViperDriver(withNan);
} catch (err) {
  nanErr = err instanceof TypeError;
}
const extra = new Uint8Array(base.byteLength + 4);
extra.set(base);
try {
  readRos2ViperDriver(extra);
} catch (err) {
  extraErr = err instanceof RangeError;
}
assert.equal(nanErr, true);
assert.equal(extraErr, true);
console.log(nanErr, extraErr);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2ViperDriver`](ros2ViperDriver.md), [`readRos2ViperControl`](readRos2ViperControl.md), and [`readRos2RassorDriver`](readRos2RassorDriver.md).

[`ros2ViperDriver`](ros2ViperDriver.md) · [`readRos2ViperControl`](readRos2ViperControl.md) · [`readRos2RassorDriver`](readRos2RassorDriver.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L144)

<!-- END GENERATED -->
