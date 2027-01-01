[PhysJS Reference](../../index.md) / [ROS 2](index.md) / streamRos2Mcap

# streamRos2Mcap

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:141`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L141)

**Usage**

```ts
streamRos2Mcap(records)
```

`streamRos2Mcap(records)` is a generator that lazily yields `Uint8Array` chunks forming a valid uncompressed, unchunked ROS 2 profile MCAP file with inline schemas and channels for `records`.

## Import

```ts
import { streamRos2Mcap } from '@danielsimonjr/physjs';
```

## Details

- Yields the 8-byte MCAP0 magic header (`0x89 'MCAP0\r\n'`), Header record (opcode `1`, profile `'ros2'`, library `'PhysJS'`), lazily emitted Schema (opcode `3`, encoding `'ros2msg'`) and Channel (opcode `4`, encoding `'cdr'`) records on first use of each type/topic, Message records (opcode `5`) with monotonic per-channel sequence numbers, DataEnd (opcode `0x0f`), Footer (opcode `2`, zeroed summary offsets/CRC), and trailing 8-byte MCAP0 magic.
- Must be consumed to completion so the DataEnd, Footer, and trailing magic bytes are emitted.
- Validates every record: `validateRos2Topic(topic)`, `0n <= stamp <= 0xffffffffffffffffn`, XCDR1 little-endian header `data[0] === 0 && data[1] === 1` (`data.byteLength >= 4`), consistent `message.type` per `topic`, at most `65535` distinct topics, and optional `received` in `[0, 0x80000000)` with `logTime >= stamp`; throws a `RangeError` on any violation.
- When `received` is omitted, `logTime` defaults to `message.stamp` (publish time).

### TypeScript signatures

```ts
function streamRos2Mcap(records: Iterable<Ros2Record>): Generator<Uint8Array>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { encodeRos2Mcap, ros2Clock, ros2Twist, streamRos2Mcap } from '@danielsimonjr/physjs';
```

### Basic Examples

Stream two clock records through `streamRos2Mcap` and verify the leading and trailing 8-byte MCAP0 magic chunks.

**In[1]:=**
```ts
const chunks = Array.from(streamRos2Mcap([
  { topic: '/clock', message: ros2Clock(0) },
  { topic: '/clock', message: ros2Clock(0.1) },
]));
const magic = [0x89, 0x4d, 0x43, 0x41, 0x50, 0x30, 0x0d, 0x0a];
assert.ok(chunks.length > 6);
assert.deepEqual(Array.from(chunks[0]), magic);
assert.deepEqual(Array.from(chunks[chunks.length - 1]), magic);
const totalBytes = chunks.reduce((s, c) => s + c.byteLength, 0);
assert.ok(totalBytes > 80);
assert.equal(chunks.length, 16);
console.log(chunks.length, totalBytes > 80);
```
**Out[1]=**
```text
16 true
```

### Scope

Accepts any lazy iterable (such as a generator) and supports optional `received` timestamps greater than or equal to `message.stamp`.

**In[2]:=**
```ts
function* gen() {
  yield { topic: '/clock', message: ros2Clock(1.0), received: 1.05 };
  yield { topic: '/cmd_vel', message: ros2Twist(1.0, [1, 0, 0], [0, 0, 0]) };
}
let count = 0;
let total = 0;
for (const chunk of streamRos2Mcap(gen())) {
  count++;
  total += chunk.byteLength;
}
assert.ok(count > 8);
assert.ok(total > 200);
assert.equal(count, 20);
console.log(count, total > 200);
```
**Out[2]=**
```text
20 true
```

### Properties and Relations

Concatenating all chunks yielded by `streamRos2Mcap(records)` produces the exact byte sequence returned by `encodeRos2Mcap(records)`.

**In[3]:=**
```ts
const records = [
  { topic: '/clock', message: ros2Clock(0.5) },
  { topic: '/cmd_vel', message: ros2Twist(0.5, [0.5, 0, 0], [0, 0, 0.1]) },
];
const chunks = Array.from(streamRos2Mcap(records));
const joined = new Uint8Array(chunks.reduce((n, c) => n + c.byteLength, 0));
let off = 0;
for (const c of chunks) { joined.set(c, off); off += c.byteLength; }
const direct = encodeRos2Mcap(records);
assert.equal(joined.byteLength, direct.byteLength);
assert.equal(joined.every((b, i) => b === direct[i]), true);
console.log(joined.byteLength === direct.byteLength, joined.every((b, i) => b === direct[i]));
```
**Out[3]=**
```text
true true
```

### Possible Issues

Publishing two different ROS message types on the same topic, or specifying `received` earlier than `message.stamp`, throws a `RangeError`.

**In[4]:=**
```ts
let typeConflict = false;
let earlyReceipt = false;
try {
  Array.from(streamRos2Mcap([
    { topic: '/mixed', message: ros2Clock(1) },
    { topic: '/mixed', message: ros2Twist(1, [0, 0, 0], [0, 0, 0]) },
  ]));
} catch (err) {
  typeConflict = err instanceof RangeError;
}
try {
  Array.from(streamRos2Mcap([
    { topic: '/clock', message: ros2Clock(2.0), received: 1.5 },
  ]));
} catch (err) {
  earlyReceipt = err instanceof RangeError;
}
assert.equal(typeConflict, true);
assert.equal(earlyReceipt, true);
console.log(typeConflict, earlyReceipt);
```
**Out[4]=**
```text
true true
```

## See Also

See [`encodeRos2Mcap`](encodeRos2Mcap.md), [`ros2SensorRecord`](ros2SensorRecord.md), [`ros2Definition`](ros2Definition.md), and [`validateRos2Topic`](validateRos2Topic.md).

[`encodeRos2Mcap`](encodeRos2Mcap.md) · [`ros2SensorRecord`](ros2SensorRecord.md) · [`ros2Definition`](ros2Definition.md) · [`validateRos2Topic`](validateRos2Topic.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L141`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L141)

<!-- END GENERATED -->
