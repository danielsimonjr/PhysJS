[PhysJS Reference](../../index.md) / [ROS 2](index.md) / readRos2Twist

# readRos2Twist

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:262`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L262)

**Usage**

```ts
readRos2Twist(data)
```

`readRos2Twist(data)` decodes a 52-byte encapsulated XCDR1 `geometry_msgs/msg/Twist` payload `data` into `{ linear, angular }`, supporting both little-endian (`CDR_LE`) and big-endian (`CDR_BE`) encapsulation headers.

## Import

```ts
import { readRos2Twist } from '@danielsimonjr/physjs';
```

## Details

- Requires `data.byteLength === 52` with encapsulation header bytes `[0, 1, 0, 0]` (little-endian) or `[0, 0, 0, 0]` (big-endian); throws `RangeError('expected encapsulated XCDR1 Twist')` otherwise.
- Reads six `float64` values starting at byte offset `4` using the endianness specified by `data[1] === 1`, returning `{ linear: [vx, vy, vz], angular: [wx, wy, wz] }` (linear m/s and angular rad/s).
- Respects `data.byteOffset` and `data.byteLength`, so subarray views over larger buffers decode accurately.
- Throws `RangeError('non-finite Twist')` if any of the six decoded numbers is `NaN` or infinite.

### TypeScript signatures

```ts
function readRos2Twist(data: Uint8Array): { linear: number[]; angular: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2Twist, ros2Twist } from '@danielsimonjr/physjs';
```

### Basic Examples

Decode an encapsulated XCDR1 `Twist` message created with `ros2Twist`.

**In[1]:=**
```ts
const payload = ros2Twist(1, [2, -1, 0.5], [0, 0.25, -0.5]).data;
const twist = readRos2Twist(payload);
assert.deepEqual(twist.linear, [2, -1, 0.5]);
assert.deepEqual(twist.angular, [0, 0.25, -0.5]);
console.log(twist.linear, twist.angular);
```
**Out[1]=**
```text
[2,-1,0.5] [0,0.25,-0.5]
```

### Scope

`readRos2Twist` decodes big-endian (`[0, 0, 0, 0]`) XCDR1 payloads as well as little-endian ones.

**In[2]:=**
```ts
const buf = new Uint8Array(52);
buf.set([0, 0, 0, 0], 0);
const view = new DataView(buf.buffer);
[1, 2, 3, 0.1, 0.2, 0.3].forEach((v, k) => view.setFloat64(4 + 8 * k, v, false));
const twist = readRos2Twist(buf);
assert.deepEqual(twist.linear, [1, 2, 3]);
assert.deepEqual(twist.angular, [0.1, 0.2, 0.3]);
console.log(twist.linear, twist.angular);
```
**Out[2]=**
```text
[1,2,3] [0.1,0.2,0.3]
```

### Properties and Relations

Decoding a `Uint8Array` subarray with a non-zero `byteOffset` reads the exact 52-byte slice.

**In[3]:=**
```ts
const raw = ros2Twist(0, [3, 4, 5], [-1, 0, 1]).data;
const padded = new Uint8Array(64);
padded.set(raw, 7);
const slice = padded.subarray(7, 59);
const twist = readRos2Twist(slice);
assert.deepEqual(twist.linear, [3, 4, 5]);
assert.deepEqual(twist.angular, [-1, 0, 1]);
assert.equal(slice.byteOffset, 7);
console.log(slice.byteOffset, twist.linear, twist.angular);
```
**Out[3]=**
```text
7 [3,4,5] [-1,0,1]
```

### Possible Issues

A wrong payload length or a `NaN` component throws a `RangeError`.

**In[4]:=**
```ts
let badLen = false;
let badNan = false;
try {
  readRos2Twist(new Uint8Array(16));
} catch (err) {
  badLen = err instanceof RangeError;
}
const withNan = new Uint8Array(ros2Twist(0, [1, 0, 0], [0, 0, 0]).data);
new DataView(withNan.buffer).setFloat64(4, Number.NaN, true);
try {
  readRos2Twist(withNan);
} catch (err) {
  badNan = err instanceof RangeError;
}
assert.equal(badLen, true);
assert.equal(badNan, true);
console.log(badLen, badNan);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2Twist`](ros2Twist.md) to encode `Twist` messages and [`createRos2VelocityController`](createRos2VelocityController.md) to drive a kinematic body from decoded `Twist` payloads.

[`ros2Twist`](ros2Twist.md) · [`createRos2VelocityController`](createRos2VelocityController.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L262`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L262)

<!-- END GENERATED -->
