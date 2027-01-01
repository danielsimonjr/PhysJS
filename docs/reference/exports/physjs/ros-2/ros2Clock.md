[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Clock

# ros2Clock

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L58)

**Usage**

```ts
ros2Clock(time)
```

`ros2Clock(time)` encodes simulation `time` in seconds as a `Ros2Message` of type `'rosgraph_msgs/msg/Clock'` containing an encapsulated little-endian XCDR1 `builtin_interfaces/Time` payload.

## Import

```ts
import { ros2Clock } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ type: 'rosgraph_msgs/msg/Clock', stamp, data }`, where `stamp` is a `bigint` timestamp in nanoseconds (`BigInt(seconds) * 1000000000n + BigInt(nanoseconds)`) and `data` is a 12-byte `Uint8Array`: 4-byte XCDR1 little-endian header `[0, 1, 0, 0]`, 4-byte `sec` (`int32` in the schema, never negative, little-endian), and 4-byte `nanosec` (`uint32` little-endian).
- Splits `time` via `seconds = Math.floor(time)` and `nanoseconds = Math.round((time - seconds) * 1e9)`. If rounding reaches `1e9`, carries `+1` into `seconds` and resets `nanoseconds` to `0`.
- Throws a `RangeError` (`'invalid ROS time'`) if `time` is negative or non-finite, and throws a `RangeError` (`'ROS seconds out of range'`) if `seconds > 0x7fffffff` (`2147483647`).

### TypeScript signatures

```ts
function ros2Clock(time: number): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2Clock } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode `1.25` seconds into a `rosgraph_msgs/msg/Clock` message and verify its nanosecond stamp and XCDR1 payload.

**In[1]:=**
```ts
const msg = ros2Clock(1.25);
const view = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const sec = view.getUint32(4, true);
const nsec = view.getUint32(8, true);
assert.equal(msg.type, 'rosgraph_msgs/msg/Clock');
assert.equal(msg.stamp, 1250000000n);
assert.equal(msg.data.byteLength, 12);
assert.deepEqual(Array.from(msg.data.subarray(0, 4)), [0, 1, 0, 0]);
assert.equal(sec, 1);
assert.equal(nsec, 250000000);
console.log(msg.type, msg.stamp, sec, nsec);
```
**Out[1]=**
```text
rosgraph_msgs/msg/Clock 1250000000n 1 250000000
```

### Scope

Encode `0` seconds and a value whose fractional nanoseconds round up to `1e9`, verifying the carry into `sec`.

**In[2]:=**
```ts
const zero = ros2Clock(0);
const carry = ros2Clock(1 - 1e-12);
const vCarry = new DataView(carry.data.buffer, carry.data.byteOffset, carry.data.byteLength);
assert.equal(zero.stamp, 0n);
assert.equal(carry.stamp, 1000000000n);
assert.equal(vCarry.getUint32(4, true), 1);
assert.equal(vCarry.getUint32(8, true), 0);
console.log(zero.stamp, carry.stamp);
```
**Out[2]=**
```text
0n 1000000000n
```

### Properties and Relations

The encoded `Ros2Message` can be written directly into an MCAP stream with `encodeRos2Mcap`.

**In[3]:=**
```ts
import { encodeRos2Mcap } from '@danielsimonjr/physjs';
const mcap = encodeRos2Mcap([{ topic: '/clock', message: ros2Clock(2.5) }]);
assert.equal(mcap[0], 0x89);
assert.equal(mcap[1], 0x4d);
assert.ok(mcap.byteLength > 32);
console.log(mcap.byteLength > 32, mcap[0]);
```
**Out[3]=**
```text
true 137
```

### Possible Issues

Negative or out-of-range (`sec > 2^31 - 1`) timestamps throw a `RangeError`.

**In[4]:=**
```ts
let negThrew = false;
let hugeThrew = false;
try {
  ros2Clock(-0.1);
} catch (err) {
  negThrew = err instanceof RangeError;
}
try {
  ros2Clock(0x80000000);
} catch (err) {
  hugeThrew = err instanceof RangeError;
}
assert.equal(negThrew, true);
assert.equal(hugeThrew, true);
console.log(negThrew, hugeThrew);
```
**Out[4]=**
```text
true true
```

## See Also

See [`encodeRos2Mcap`](encodeRos2Mcap.md), [`streamRos2Mcap`](streamRos2Mcap.md), and [`ros2Transforms`](ros2Transforms.md).

[`encodeRos2Mcap`](encodeRos2Mcap.md) · [`streamRos2Mcap`](streamRos2Mcap.md) · [`ros2Transforms`](ros2Transforms.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/messages.ts#L58)

<!-- END GENERATED -->
