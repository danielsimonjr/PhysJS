[PhysJS Reference](../../index.md) / [ROS 2](index.md) / encodeRos2Mcap

# encodeRos2Mcap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:212`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/mcap.ts#L212)

**Usage**

```ts
encodeRos2Mcap(records)
```

`encodeRos2Mcap(records)` buffers all chunks produced by `streamRos2Mcap(records)` into a single contiguous `Uint8Array` containing a ROS 2 profile, uncompressed, unchunked MCAP file with inline schemas.

## Import

```ts
import { encodeRos2Mcap } from '@danielsimonjr/physjs';
```

## Details

- Returns a complete `Uint8Array` starting and ending with the 8-byte MCAP0 magic sequence (`0x89, 0x4d, 0x43, 0x41, 0x50, 0x30, 0x0d, 0x0a`), with Header profile `'ros2'` and library `'PhysJS'`, inline `ros2msg` schemas, `cdr` channels, Message records, DataEnd, and Footer (without optional summary indexes or CRCs).
- Accepts any `Iterable<Ros2Record>` (including empty iterables, which still produce a valid empty MCAP file with Header, DataEnd, Footer, and both magic markers).
- Enforces all `streamRos2Mcap` validation rules: valid fully qualified topics, valid non-negative nanosecond stamps, XCDR1 little-endian headers (`[0, 1]`), consistent message type per topic, and `received` >= acquisition time.
- For very large recordings where keeping the full file in memory is undesirable, consume `streamRos2Mcap(records)` chunk by chunk instead.

### TypeScript signatures

```ts
function encodeRos2Mcap(records: Iterable<Ros2Record>): Uint8Array
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { encodeRos2Mcap, ros2Clock, ros2Twist } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a sequence of ROS 2 messages into a single MCAP `Uint8Array` and verify the magic header, footer, and embedded profile string.

**In[1]:=**
```ts
const mcap = encodeRos2Mcap([
  { topic: '/clock', message: ros2Clock(0) },
  { topic: '/cmd_vel', message: ros2Twist(0, [1, 0, 0], [0, 0, 0.2]) },
]);
const magic = [0x89, 0x4d, 0x43, 0x41, 0x50, 0x30, 0x0d, 0x0a];
assert.deepEqual(Array.from(mcap.subarray(0, 8)), magic);
assert.deepEqual(Array.from(mcap.subarray(mcap.byteLength - 8)), magic);
const text = new TextDecoder('latin1').decode(mcap);
assert.ok(text.includes('ros2'));
assert.ok(text.includes('PhysJS'));
assert.ok(text.includes('/cmd_vel'));
assert.ok(mcap.byteLength > 200);
console.log(mcap.byteLength > 200, text.includes('/cmd_vel'));
```
**Out[1]=**
```text
true true
```

### Scope

Encoding an empty record list produces a minimal valid MCAP file containing Header, DataEnd, Footer, and both 8-byte magic markers.

**In[2]:=**
```ts
const empty = encodeRos2Mcap([]);
const magic = [0x89, 0x4d, 0x43, 0x41, 0x50, 0x30, 0x0d, 0x0a];
assert.deepEqual(Array.from(empty.subarray(0, 8)), magic);
assert.deepEqual(Array.from(empty.subarray(empty.byteLength - 8)), magic);
assert.equal(empty[8], 1);
assert.equal(empty.byteLength, 85);
console.log(empty.byteLength, empty[8]);
```
**Out[2]=**
```text
85 1
```

### Properties and Relations

Multiple messages sharing the same ROS 2 message type on different topics emit the schema definition only once.

**In[3]:=**
```ts
const mcap = encodeRos2Mcap([
  { topic: '/a/cmd_vel', message: ros2Twist(0, [1, 0, 0], [0, 0, 0]) },
  { topic: '/b/cmd_vel', message: ros2Twist(0, [2, 0, 0], [0, 0, 0]) },
]);
const text = new TextDecoder('latin1').decode(mcap);
const schemaHits = text.split('geometry_msgs/msg/Twist').length - 1;
assert.equal(schemaHits, 1);
assert.ok(text.includes('/a/cmd_vel'));
assert.ok(text.includes('/b/cmd_vel'));
console.log(schemaHits);
```
**Out[3]=**
```text
1
```

### Possible Issues

Supplying a malformed CDR payload (not starting with `[0, 1]`) or an invalid topic name throws a `RangeError`.

**In[4]:=**
```ts
let badCdr = false;
let badTopic = false;
try {
  encodeRos2Mcap([{ topic: '/clock', message: { type: 'rosgraph_msgs/msg/Clock', stamp: 0n, data: new Uint8Array([9, 9, 0, 0]) } }]);
} catch (err) {
  badCdr = err instanceof RangeError;
}
try {
  encodeRos2Mcap([{ topic: 'clock', message: ros2Clock(0) }]);
} catch (err) {
  badTopic = err instanceof RangeError;
}
assert.equal(badCdr, true);
assert.equal(badTopic, true);
console.log(badCdr, badTopic);
```
**Out[4]=**
```text
true true
```

## See Also

See [`streamRos2Mcap`](streamRos2Mcap.md), [`ros2SensorRecord`](ros2SensorRecord.md), [`ros2Definition`](ros2Definition.md), and [`validateRos2Topic`](validateRos2Topic.md).

[`streamRos2Mcap`](streamRos2Mcap.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`ros2Definition`](ros2Definition.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L212`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/mcap.ts#L212)

<!-- END GENERATED -->
