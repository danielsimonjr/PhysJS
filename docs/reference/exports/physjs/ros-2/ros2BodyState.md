[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2BodyState

# ros2BodyState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/chrono.ts#L20)

**Usage**

```ts
ros2BodyState(world, body, name, acceleration)
```

`ros2BodyState(world, body, name, acceleration)` encodes the pose, twist, and linear/angular acceleration of a 3-D `body` in `world` at `world.time` following Chrono 10 `ChROSBodyHandler` conventions, returning four stamped `Ros2Message` objects: `{ pose, twist, accel, body }`.

## Import

```ts
import { ros2BodyState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ pose, twist, accel, body }` typed as `'geometry_msgs/msg/PoseStamped'`, `'geometry_msgs/msg/TwistStamped'`, `'geometry_msgs/msg/AccelStamped'`, and `'chrono_ros_interfaces/msg/Body'`, all stamped with `frame_id = name` and `world.time`.
- Follows Chrono 10 `ChROSBodyHandler` frame conventions: position, orientation, linear velocity, and `acceleration.linear` are encoded in world axes, while angular velocity (`getAngularVelocity`, rad/s) and `acceleration.angular` (rad/s^2) are transformed into body-local axes via `directionToLocal(pose, ...)`.
- Reorders PhysJS internal `[w, x, y, z]` unit quaternions (angles in radians) into ROS 2 `geometry_msgs/Quaternion` `[x, y, z, w]` (`float64 x, y, z, w`) via `writePose`.
- Throws `TypeError('expected a 3D body')` if `world.dims !== 3`, `RangeError('expected three angular components')` if `acceleration.angular.length !== 3`, and `RangeError` if `name` is an invalid ROS frame ID or any vector has wrong length / non-finite elements.

### TypeScript signatures

```ts
function ros2BodyState(world: World, body: BodyHandle, name: string, acceleration: Ros2BodyAcceleration): { pose: Ros2Message; twist: Ros2Message; accel: Ros2Message; body: Ros2Message; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, ros2BodyState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode all four Chrono ROS body messages for a rotated 3-D body and verify world linear velocity vs. body-frame angular velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, -9.81] });
const b = addBody(world, {
  type: 'dynamic',
  mass: 2,
  position: [1, 2, 3],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  linearVelocity: [0, 4, 0],
  angularVelocity: [0, 2, 0],
});
const out = ros2BodyState(world, b, 'chassis', { linear: [0, 0, -9.81], angular: [0, 0, 1] });
assert.equal(out.pose.type, 'geometry_msgs/msg/PoseStamped');
assert.equal(out.twist.type, 'geometry_msgs/msg/TwistStamped');
assert.equal(out.accel.type, 'geometry_msgs/msg/AccelStamped');
assert.equal(out.body.type, 'chrono_ros_interfaces/msg/Body');
const tv = new DataView(out.twist.data.buffer, out.twist.data.byteOffset, out.twist.data.byteLength);
const tStart = out.twist.data.byteLength - 48;
const lin = [0, 8, 16].map((o) => tv.getFloat64(tStart + o, true));
const ang = [24, 32, 40].map((o) => tv.getFloat64(tStart + o, true));
assert.deepEqual(lin, [0, 4, 0]);
assert.ok(Math.abs(ang[0] - 2) < 1e-12);
assert.ok(Math.abs(ang[1]) < 1e-12);
assert.ok(Math.abs(ang[2]) < 1e-12);
console.log(lin, ang.map((x) => Number(x.toFixed(4))));
```
**Out[1]=**
```text
[0,4,0] [2,0,0]
```

### Scope

Verify that the combined `body` message ends with the exact pose (7 doubles), twist (6 doubles), and accel (6 doubles) payloads in ROS `[x, y, z, w]` quaternion order.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [2, 3, 4],
  rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
});
const out = ros2BodyState(world, b, 'link', { linear: [1, -1, 0], angular: [0, 0, 3] });
const v = new DataView(out.body.data.buffer, out.body.data.byteOffset, out.body.data.byteLength);
const base = out.body.data.byteLength - 19 * 8;
const pos = [0, 8, 16].map((o) => v.getFloat64(base + o, true));
const quat = [24, 32, 40, 48].map((o) => v.getFloat64(base + o, true));
const linAcc = [104, 112, 120].map((o) => v.getFloat64(base + o, true));
assert.deepEqual(pos, [2, 3, 4]);
assert.ok(Math.abs(quat[1] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(quat[3] - Math.SQRT1_2) < 1e-12);
assert.deepEqual(linAcc, [1, -1, 0]);
assert.ok(Math.abs(quat[0]) < 1e-12);
assert.ok(Math.abs(quat[2]) < 1e-12);
console.log(pos, quat.map((x) => Number(x.toFixed(4))), linAcc);
```
**Out[2]=**
```text
[2,3,4] [0,0.7071,0,0.7071] [1,-1,0]
```

### Properties and Relations

All four returned messages share the identical nanosecond `stamp` corresponding to `world.time`.

**In[3]:=**
```ts
import { step } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.2);
const out = ros2BodyState(world, b, 'body', { linear: [0, 0, 0], angular: [0, 0, 0] });
assert.equal(out.pose.stamp, 200000000n);
assert.equal(out.twist.stamp, out.pose.stamp);
assert.equal(out.accel.stamp, out.pose.stamp);
assert.equal(out.body.stamp, out.pose.stamp);
console.log(out.pose.stamp, out.body.stamp === out.pose.stamp);
```
**Out[3]=**
```text
200000000n true
```

### Possible Issues

Calling `ros2BodyState` on a 2-D world throws a `TypeError`, and passing a non-3-element `acceleration.angular` throws a `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const b2 = addBody(w2, { type: 'static' });
let badDim = false;
let badAng = false;
try {
  ros2BodyState(w2, b2, 'body', { linear: [0, 0, 0], angular: [0, 0, 0] });
} catch (err) {
  badDim = err instanceof TypeError;
}
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(w3, { type: 'static' });
try {
  ros2BodyState(w3, b3, 'body', { linear: [0, 0, 0], angular: [0, 0] });
} catch (err) {
  badAng = err instanceof RangeError;
}
assert.equal(badDim, true);
assert.equal(badAng, true);
console.log(badDim, badAng);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2RoverState`](ros2RoverState.md), [`ros2Odometry`](ros2Odometry.md), [`ros2Transforms`](ros2Transforms.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2RoverState`](ros2RoverState.md) · [`ros2Odometry`](ros2Odometry.md) · [`ros2Transforms`](ros2Transforms.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/chrono.ts#L20)

<!-- END GENERATED -->
