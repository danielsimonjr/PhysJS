[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2JointState

# ros2JointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:234`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/messages.ts#L234)

**Usage**

```ts
ros2JointState(frameId, sample)
```

`ros2JointState(frameId, sample)` encodes a `Ros2JointSample` (`{ time, names, position?, velocity?, effort? }`) into an encapsulated XCDR1 `sensor_msgs/msg/JointState` `Ros2Message` stamped with `frameId` and `sample.time`.

## Import

```ts
import { ros2JointState } from '@danielsimonjr/physjs';
```

## Details

- `frameId` must be a valid non-empty ROS frame ID without leading `'/'` or whitespace (`RangeError('invalid ROS frame ID')`).
- `sample.names` must contain distinct non-empty joint name strings; duplicate or empty names throw `RangeError('expected distinct joint names')`.
- `position`, `velocity`, and `effort` are each optional `ArrayLike<number>` sequences. When omitted, an empty sequence (`length = 0`) is written; when provided, its length must equal `sample.names.length` (otherwise `RangeError('joint value count mismatch')`) and all elements must be finite `float64` values (rotary angles in radians and angular speeds in rad/s by ROS 2 convention).
- Returns `{ type: 'sensor_msgs/msg/JointState', stamp, data }`.

### TypeScript signatures

```ts
function ros2JointState(frameId: string, sample: Ros2JointSample): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2JointState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode positions, velocities, and efforts for two named joints into a `sensor_msgs/msg/JointState` message.

**In[1]:=**
```ts
const msg = ros2JointState('base_link', {
  time: 1.5,
  names: ['shoulder', 'elbow'],
  position: [0.5, -0.25],
  velocity: [0.1, -0.2],
  effort: [12, 6],
});
assert.equal(msg.type, 'sensor_msgs/msg/JointState');
assert.equal(msg.stamp, 1500000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const lastEffort = v.getFloat64(msg.data.byteLength - 8, true);
assert.equal(lastEffort, 6);
console.log(msg.type, msg.stamp, lastEffort);
```
**Out[1]=**
```text
sensor_msgs/msg/JointState 1500000000n 6
```

### Scope

Omitted `velocity` and `effort` arrays are encoded as zero-length CDR sequences, and typed arrays are accepted for `position`.

**In[2]:=**
```ts
const msg = ros2JointState('arm', {
  time: 0.2,
  names: ['j1'],
  position: new Float64Array([1.25]),
});
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const effortLen = v.getUint32(msg.data.byteLength - 4, true);
const velLen = v.getUint32(msg.data.byteLength - 8, true);
const posVal = v.getFloat64(msg.data.byteLength - 16, true);
assert.equal(posVal, 1.25);
assert.equal(velLen, 0);
assert.equal(effortLen, 0);
console.log(posVal, velLen, effortLen);
```
**Out[2]=**
```text
1.25 0 0
```

### Properties and Relations

An empty joint list encodes four consecutive zero-length sequences (`name`, `position`, `velocity`, `effort`).

**In[3]:=**
```ts
const msg = ros2JointState('base', { time: 0, names: [] });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const tail = msg.data.byteLength - 16;
const counts = [0, 4, 8, 12].map((o) => v.getUint32(tail + o, true));
assert.deepEqual(counts, [0, 0, 0, 0]);
console.log(counts);
```
**Out[3]=**
```text
[0,0,0,0]
```

### Possible Issues

Duplicate joint names or mismatched array lengths throw a `RangeError`.

**In[4]:=**
```ts
let dup = false;
let mismatch = false;
try {
  ros2JointState('base', { time: 0, names: ['j1', 'j1'] });
} catch (err) {
  dup = err instanceof RangeError;
}
try {
  ros2JointState('base', { time: 0, names: ['j1', 'j2'], position: [0] });
} catch (err) {
  mismatch = err instanceof RangeError;
}
assert.equal(dup, true);
assert.equal(mismatch, true);
console.log(dup, mismatch);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2Transforms`](ros2Transforms.md), [`ros2ActuatorState`](ros2ActuatorState.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2Transforms`](ros2Transforms.md) · [`ros2ActuatorState`](ros2ActuatorState.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L234`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/messages.ts#L234)

<!-- END GENERATED -->
