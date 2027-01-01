[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2RoverState

# ros2RoverState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L76)

**Usage**

```ts
ros2RoverState(world, body, model, acceleration)
```

`ros2RoverState(world, body, model, acceleration)` encodes the headerless Chrono rover state (`chrono_ros_interfaces/msg/Viper` or `chrono_ros_interfaces/msg/Rassor`) of a 3-D `body` in `world` at `world.time`, packing pose, twist, and acceleration in a fixed 156-byte XCDR1 payload.

## Import

```ts
import { ros2RoverState } from '@danielsimonjr/physjs';
```

## Details

- `model` must be `'Viper'` or `'Rassor'`, `world.dims` must equal `3`, and `acceleration.angular.length` must equal `3`; violating any of these throws `TypeError('expected a 3D rover state')`. A wrong-length `acceleration.linear` throws `RangeError('expected three ROS components')`, and a non-finite value throws `RangeError`.
- Unlike `ros2BodyState`, the rover message omits `std_msgs/Header`: its payload is always 156 bytes (4-byte XCDR1 little-endian header `[0, 1, 0, 0]` plus 19 little-endian `float64` values: 3 position, 4 orientation quaternion, 3 linear velocity, 3 angular velocity, 3 linear acceleration, 3 angular acceleration).
- Uses the same Chrono frame conventions as `ros2BodyState`: position, orientation, linear velocity, and `acceleration.linear` are in world axes (`writePose` reorders the PhysJS `[w, x, y, z]` unit quaternion to ROS 2 `[x, y, z, w]`), while angular velocity (rad/s) and `acceleration.angular` (rad/s^2) are rotated into body-local axes via `directionToLocal`.
- Returns `{ type: 'chrono_ros_interfaces/msg/Viper' | 'chrono_ros_interfaces/msg/Rassor', stamp, data }`.

### TypeScript signatures

```ts
function ros2RoverState(world: World, body: BodyHandle, model: "Viper" | "Rassor", acceleration: Ros2BodyAcceleration): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, ros2RoverState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a `'Viper'` rover state for a rotated 3-D chassis and verify the 156-byte layout, ROS `[x, y, z, w]` quaternion, and body-frame angular velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, -1.62] });
const chassis = addBody(world, {
  type: 'dynamic',
  mass: 400,
  position: [1, 2, 0.5],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  linearVelocity: [0, 1.5, 0],
  angularVelocity: [0, 0.4, 0],
});
const msg = ros2RoverState(world, chassis, 'Viper', { linear: [0, 0, -1.62], angular: [0, 0, 0.2] });
assert.equal(msg.type, 'chrono_ros_interfaces/msg/Viper');
assert.equal(msg.data.byteLength, 156);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const quat = [0, 1, 2, 3].map((i) => v.getFloat64(4 + (3 + i) * 8, true));
const linVel = [0, 1, 2].map((i) => v.getFloat64(4 + (7 + i) * 8, true));
const angVel = [0, 1, 2].map((i) => v.getFloat64(4 + (10 + i) * 8, true));
assert.ok(Math.abs(quat[2] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(quat[3] - Math.SQRT1_2) < 1e-12);
assert.deepEqual(linVel, [0, 1.5, 0]);
assert.ok(Math.abs(angVel[0] - 0.4) < 1e-12);
console.log(msg.data.byteLength, quat.map((x) => Number(x.toFixed(4))), angVel.map((x) => Number(x.toFixed(4))));
```
**Out[1]=**
```text
156 [0,0,0.7071,0.7071] [0.4,0,0]
```

### Scope

Encode a `'Rassor'` rover state and inspect the linear and angular acceleration doubles at the tail of the 156-byte buffer.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 50, position: [0, 0, 0] });
const msg = ros2RoverState(world, body, 'Rassor', { linear: [0.5, -0.25, 0], angular: [0, 0, -0.1] });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const linAcc = [0, 1, 2].map((i) => v.getFloat64(4 + (13 + i) * 8, true));
const angAcc = [0, 1, 2].map((i) => v.getFloat64(4 + (16 + i) * 8, true));
assert.equal(msg.type, 'chrono_ros_interfaces/msg/Rassor');
assert.deepEqual(linAcc, [0.5, -0.25, 0]);
assert.deepEqual(angAcc, [0, 0, -0.1]);
console.log(msg.type, linAcc, angAcc);
```
**Out[2]=**
```text
chrono_ros_interfaces/msg/Rassor [0.5,-0.25,0] [0,0,-0.1]
```

### Properties and Relations

The 19 trailing `float64` values of `ros2RoverState` match the 19 trailing `float64` values of `ros2BodyState(...).body` bit-for-bit.

**In[3]:=**
```ts
import { ros2BodyState } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 10, position: [3, 4, 5], linearVelocity: [1, 2, 3], angularVelocity: [0.1, 0.2, 0.3] });
const acc = { linear: [0, -1, 0], angular: [0.05, 0, -0.05] };
const rover = ros2RoverState(world, body, 'Viper', acc);
const full = ros2BodyState(world, body, 'viper', acc).body;
const roverTail = rover.data.subarray(4);
const fullTail = full.data.subarray(full.data.byteLength - 152);
assert.equal(roverTail.byteLength, 152);
assert.equal(roverTail.every((b, i) => b === fullTail[i]), true);
console.log(roverTail.byteLength, roverTail.every((b, i) => b === fullTail[i]));
```
**Out[3]=**
```text
152 true
```

### Possible Issues

Passing an unknown rover `model` or a 2-D `world` throws a `TypeError`.

**In[4]:=**
```ts
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(w3, { type: 'static' });
let badModel = false;
let badDim = false;
try {
  ros2RoverState(w3, b3, 'Curiosity', { linear: [0, 0, 0], angular: [0, 0, 0] });
} catch (err) {
  badModel = err instanceof TypeError;
}
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const b2 = addBody(w2, { type: 'static' });
try {
  ros2RoverState(w2, b2, 'Viper', { linear: [0, 0, 0], angular: [0, 0, 0] });
} catch (err) {
  badDim = err instanceof TypeError;
}
assert.equal(badModel, true);
assert.equal(badDim, true);
console.log(badModel, badDim);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2BodyState`](ros2BodyState.md), [`ros2ViperDriver`](ros2ViperDriver.md), [`ros2RassorDriver`](ros2RassorDriver.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2BodyState`](ros2BodyState.md) · [`ros2ViperDriver`](ros2ViperDriver.md) · [`ros2RassorDriver`](ros2RassorDriver.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L76)

<!-- END GENERATED -->
