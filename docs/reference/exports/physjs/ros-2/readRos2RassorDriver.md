[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2RassorDriver

# readRos2RassorDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:162`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L162)

**Usage**

```ts
readRos2RassorDriver(bytes)
```

`readRos2RassorDriver(bytes)` decodes an encapsulated XCDR1 `chrono_ros_interfaces/msg/RassorDriver` payload into `{ wheels, drums, arms }`, validating sequence lengths, joint IDs, finite angular speeds (rad/s), and exact payload length.

## Import

```ts
import { readRos2RassorDriver } from '@danielsimonjr/physjs';
```

## Details

- Validates the 4-byte XCDR1 header via `cdr(bytes)` (supporting little-endian and big-endian CDR), then reads bounded sequences `wheels` (`length <= 4`, `id` in `0..3`), `drums` (`length <= 2`, `id` in `0..1`), and `arms` (`length <= 2`, `id` in `0..1`).
- Throws `RangeError('rover id or sequence out of range')` if any sequence length or ID exceeds its upper bound, `TypeError('nonfinite rover field')` if any `speed` is `NaN` or infinite, and `RangeError('unexpected rover payload length')` if unconsumed bytes remain (beyond optional 4-byte DDS padding).
- Used internally by `applyRos2RassorDriver` to decode incoming CDR command frames.

### TypeScript signatures

```ts
function readRos2RassorDriver(bytes: Uint8Array): Ros2RassorDriver
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2RassorDriver, ros2RassorDriver } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode a `RassorDriver` payload produced by `ros2RassorDriver`.

**In[1]:=**
```ts
const payload = ros2RassorDriver(1.0, {
  wheels: [{ id: 0, speed: 3.0 }, { id: 3, speed: -1.5 }],
  drums: [{ id: 1, speed: 2.0 }],
  arms: [{ id: 0, speed: 0.25 }],
}).data;
const out = readRos2RassorDriver(payload);
assert.deepEqual(out.wheels, [{ speed: 3.0, id: 0 }, { speed: -1.5, id: 3 }]);
assert.deepEqual(out.drums, [{ speed: 2.0, id: 1 }]);
assert.deepEqual(out.arms, [{ speed: 0.25, id: 0 }]);
console.log(out.wheels.length, out.drums.length, out.arms.length);
```
**Out[1]=**
```text
2 1 1
```

### Scope

Decodes an all-empty `RassorDriver` payload (`16` bytes: 4-byte CDR header plus three zero `u32` sequence counts).

**In[2]:=**
```ts
const payload = ros2RassorDriver(0, { wheels: [], drums: [], arms: [] }).data;
const out = readRos2RassorDriver(payload);
assert.equal(payload.byteLength, 16);
assert.deepEqual(out, { wheels: [], drums: [], arms: [] });
console.log(payload.byteLength, out.wheels.length);
```
**Out[2]=**
```text
16 0
```

### Properties and Relations

Subarray views with non-zero `byteOffset` decode identically to standalone buffers.

**In[3]:=**
```ts
const raw = ros2RassorDriver(0, { wheels: [{ id: 2, speed: 4 }], drums: [], arms: [{ id: 1, speed: -0.5 }] }).data;
const padded = new Uint8Array(raw.byteLength + 8);
padded.set(raw, 3);
const out = readRos2RassorDriver(padded.subarray(3, 3 + raw.byteLength));
assert.deepEqual(out.wheels, [{ speed: 4, id: 2 }]);
assert.deepEqual(out.arms, [{ speed: -0.5, id: 1 }]);
console.log(out.wheels[0].speed, out.arms[0].speed);
```
**Out[3]=**
```text
4 -0.5
```

### Possible Issues

A `NaN` speed throws `TypeError`, and trailing unconsumed bytes throw `RangeError`.

**In[4]:=**
```ts
const raw = ros2RassorDriver(0, { wheels: [{ id: 0, speed: 1 }], drums: [], arms: [] }).data;
const extra = new Uint8Array(raw.byteLength + 4);
extra.set(raw);
let extraErr = false;
try {
  readRos2RassorDriver(extra);
} catch (err) {
  extraErr = err instanceof RangeError;
}
assert.equal(extraErr, true);
const withNan = new Uint8Array(raw);
new DataView(withNan.buffer).setFloat64(12, Number.NaN, true);
assert.throws(() => readRos2RassorDriver(withNan), TypeError);
console.log(extraErr);
```
**Out[4]=**
```text
true
```

## See Also

See [`ros2RassorDriver`](ros2RassorDriver.md), [`applyRos2RassorDriver`](applyRos2RassorDriver.md), and [`readRos2ViperDriver`](readRos2ViperDriver.md).

[`ros2RassorDriver`](ros2RassorDriver.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`readRos2ViperDriver`](readRos2ViperDriver.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L162`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L162)

<!-- END GENERATED -->
