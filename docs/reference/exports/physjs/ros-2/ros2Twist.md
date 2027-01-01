[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Twist

# ros2Twist

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:254`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/messages.ts#L254)

**Usage**

```ts
ros2Twist(time, linear, angular)
```

`ros2Twist(time, linear, angular)` encodes 3-component `linear` velocity (m/s) and `angular` velocity (rad/s) vectors at simulation `time` into an encapsulated XCDR1 `geometry_msgs/msg/Twist` `Ros2Message`.

## Import

```ts
import { ros2Twist } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ type: 'geometry_msgs/msg/Twist', stamp, data }`, where `data` is a 52-byte `Uint8Array`: 4-byte XCDR1 little-endian header `[0, 1, 0, 0]` followed by six little-endian IEEE-754 `float64` values `[linear[0], linear[1], linear[2], angular[0], angular[1], angular[2]]`.
- Both `linear` and `angular` must be 3-element `ArrayLike<number>` sequences of finite numbers; wrong length throws `RangeError('expected three ROS components')` and non-finite elements throw `RangeError('expected finite ROS sample')`.
- `angular` components are angular velocity rates in rad/s about the `x`, `y`, and `z` axes (unstamped `geometry_msgs/Twist` carries no header frame; `createRos2VelocityController` interprets them in `'body'` or `'world'` frame).
- Throws a `RangeError` if `time` is negative, non-finite, or exceeds `0x7fffffff` seconds.

### TypeScript signatures

```ts
function ros2Twist(time: number, linear: ArrayLike<number>, angular: ArrayLike<number>): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2Twist, ros2Twist } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode linear and angular velocity commands into a 52-byte `geometry_msgs/msg/Twist` payload.

**In[1]:=**
```ts
const msg = ros2Twist(0.5, [1.5, 0, 0], [0, 0, 0.4]);
assert.equal(msg.type, 'geometry_msgs/msg/Twist');
assert.equal(msg.stamp, 500000000n);
assert.equal(msg.data.byteLength, 52);
const decoded = readRos2Twist(msg.data);
assert.deepEqual(decoded.linear, [1.5, 0, 0]);
assert.deepEqual(decoded.angular, [0, 0, 0.4]);
console.log(msg.data.byteLength, decoded.linear, decoded.angular);
```
**Out[1]=**
```text
52 [1.5,0,0] [0,0,0.4]
```

### Scope

`ros2Twist` accepts `Float64Array` typed arrays as well as plain arrays for `linear` and `angular`.

**In[2]:=**
```ts
const msg = ros2Twist(2, new Float64Array([0, -2, 0.5]), new Float64Array([0.1, -0.2, 0.3]));
const decoded = readRos2Twist(msg.data);
assert.deepEqual(decoded.linear, [0, -2, 0.5]);
assert.deepEqual(decoded.angular, [0.1, -0.2, 0.3]);
console.log(decoded.linear, decoded.angular);
```
**Out[2]=**
```text
[0,-2,0.5] [0.1,-0.2,0.3]
```

### Properties and Relations

`readRos2Twist(ros2Twist(t, lin, ang).data)` recovers the exact binary64 linear and angular vectors.

**In[3]:=**
```ts
const lin = [2.25, -0.75, 1.125];
const ang = [-0.5, 0.25, 1.5];
const roundTrip = readRos2Twist(ros2Twist(1.25, lin, ang).data);
assert.deepEqual(roundTrip.linear, lin);
assert.deepEqual(roundTrip.angular, ang);
console.log(roundTrip.linear, roundTrip.angular);
```
**Out[3]=**
```text
[2.25,-0.75,1.125] [-0.5,0.25,1.5]
```

### Possible Issues

Passing a 2-component vector or a non-finite entry throws a `RangeError`.

**In[4]:=**
```ts
let badLen = false;
let badVal = false;
try {
  ros2Twist(0, [1, 2], [0, 0, 0]);
} catch (err) {
  badLen = err instanceof RangeError;
}
try {
  ros2Twist(0, [1, 0, 0], [0, 0, Number.POSITIVE_INFINITY]);
} catch (err) {
  badVal = err instanceof RangeError;
}
assert.equal(badLen, true);
assert.equal(badVal, true);
console.log(badLen, badVal);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2Twist`](readRos2Twist.md) to decode `Twist` payloads and [`createRos2VelocityController`](createRos2VelocityController.md) to apply them to a 3-D kinematic body.

[`readRos2Twist`](readRos2Twist.md) · [`createRos2VelocityController`](createRos2VelocityController.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L254`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/ros2/messages.ts#L254)

<!-- END GENERATED -->
