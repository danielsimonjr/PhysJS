[PhysJS Reference](../../index.md) / [ROS 2](index.md) / validateRos2Topic

# validateRos2Topic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/mcap.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L92)

**Usage**

```ts
validateRos2Topic(topic)
```

`validateRos2Topic(topic)` validates that `topic` is a fully qualified ROS 2 topic name matching `/^\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*$/`, returning `undefined` when valid and throwing a `RangeError` otherwise.

## Import

```ts
import { validateRos2Topic } from '@danielsimonjr/physjs';
```

## Details

- Requires `topic` to be a `string` starting with a leading `'/'` followed by one or more `'/'`-separated segments, where each segment begins with an ASCII letter or underscore (`[A-Za-z_]`) and continues with word characters (`[A-Za-z0-9_]`).
- Rejects relative names without a leading `'/'`, trailing slashes, empty segments (`//`), spaces, hyphens, segments starting with digits, and non-string values by throwing `RangeError('expected fully qualified ROS topic')`.
- Called internally by `streamRos2Mcap`, `encodeRos2Mcap`, and `createRos2Bridge` to reject malformed topic names before writing MCAP channels or WebSocket advertisements.

### TypeScript signatures

```ts
function validateRos2Topic(topic: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { validateRos2Topic } from '@danielsimonjr/physjs';
```

### Basic Examples

Validate well-formed single-segment and namespaced ROS 2 topic strings.

**In[1]:=**
```ts
const r1 = validateRos2Topic('/clock');
const r2 = validateRos2Topic('/robot_1/imu/data_raw');
assert.equal(r1, undefined);
assert.equal(r2, undefined);
console.log(r1 === undefined, r2 === undefined);
```
**Out[1]=**
```text
true true
```

### Scope

Leading underscores and digits after the first character in any segment are accepted.

**In[2]:=**
```ts
const topics = ['/_internal', '/ns2/sensor_0/scan', '/tf'];
for (const t of topics) {
  assert.equal(validateRos2Topic(t), undefined);
}
assert.equal(topics.length, 3);
console.log(topics.length);
```
**Out[2]=**
```text
3
```

### Properties and Relations

`streamRos2Mcap` enforces `validateRos2Topic` on every record, so a topic that passes `validateRos2Topic` is accepted by MCAP encoding.

**In[3]:=**
```ts
import { encodeRos2Mcap, ros2Clock } from '@danielsimonjr/physjs';
const topic = '/sim/clock';
assert.equal(validateRos2Topic(topic), undefined);
const bytes = encodeRos2Mcap([{ topic, message: ros2Clock(1) }]);
assert.ok(bytes.byteLength > 16);
console.log(bytes.byteLength > 16);
```
**Out[3]=**
```text
true
```

### Possible Issues

Relative names, trailing slashes, hyphens, and digit-leading segments all throw a `RangeError`.

**In[4]:=**
```ts
const invalid = ['clock', '/clock/', '/a//b', '/robot-1/cmd', '/1bot/odom', ''];
let rejected = 0;
for (const bad of invalid) {
  try {
    validateRos2Topic(bad);
  } catch (err) {
    if (err instanceof RangeError) rejected++;
  }
}
assert.equal(rejected, invalid.length);
console.log(rejected);
```
**Out[4]=**
```text
6
```

## See Also

See [`streamRos2Mcap`](streamRos2Mcap.md), [`encodeRos2Mcap`](encodeRos2Mcap.md), [`createRos2Bridge`](createRos2Bridge.md), and [`ros2Definition`](ros2Definition.md).

[`streamRos2Mcap`](streamRos2Mcap.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md) · [`createRos2Bridge`](createRos2Bridge.md) · [`ros2Definition`](ros2Definition.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/mcap.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/mcap.ts#L92)

<!-- END GENERATED -->
