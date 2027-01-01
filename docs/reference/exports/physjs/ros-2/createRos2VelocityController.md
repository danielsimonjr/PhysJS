[PhysJS Reference](../../index.md) / [ROS 2](index.md) / createRos2VelocityController

# createRos2VelocityController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/velocity.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/velocity.ts#L14)

**Usage**

```ts
createRos2VelocityController(world, body, options?)
```

`createRos2VelocityController(world, body, options?)` creates a dead-man-timeout controller that decodes incoming `geometry_msgs/msg/Twist` CDR payloads via `receive(data)` and applies the linear (m/s) and angular (rad/s) velocities to a 3-D `'kinematic-velocity'` `body` in `world` when `apply()` is called before each step.

## Import

```ts
import { createRos2VelocityController } from '@danielsimonjr/physjs';
```

## Details

- Requires `world.dims === 3` and `getBodyType(world, body) === 'kinematic-velocity'` (validated on creation and on every `receive`, `apply`, and `stop` call; throws `TypeError('expected a velocity-controlled 3D kinematic body')` otherwise).
- `options.timeout` (default `0.25` seconds) must be a finite positive number (`RangeError('invalid command timeout')`). `options.frame` defaults to `'body'` and accepts `'body'` or `'world'` (`RangeError('invalid command frame')`).
- When `frame === 'body'`, `apply()` transforms the received linear and angular velocity vectors from body-local axes to world axes using the body's current orientation (`directionToWorld(bodyPose(world, body), v)`, where PhysJS stores `[w, x, y, z]` unit quaternions with angles in radians); when `frame === 'world'`, velocities are applied directly in world axes.
- `apply()` returns `true` while `received <= world.time < received + timeout`, and calls `stop()` (zeroing linear and angular velocity and clearing the active command) and returns `false` if no command is active, the timeout has elapsed, or `world.time` jumped backwards.

### TypeScript signatures

```ts
function createRos2VelocityController(world: World, body: BodyHandle, options?: Ros2VelocityOptions): { receive(data: Uint8Array): void; apply(): boolean; stop: () => void; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createRos2VelocityController, createWorld, getAngularVelocity, getLinearVelocity, ros2Twist, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a rotated 3-D `kinematic-velocity` body in `'body'` frame (default): forward `+x` command rotates into world `+y` when the body is yawed `+pi/2` rad about `+z`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'kinematic-velocity',
  position: [0, 0, 0],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
});
const ctrl = createRos2VelocityController(world, body);
ctrl.receive(ros2Twist(0, [2, 0, 0], [0, 0, 0.5]).data);
const active = ctrl.apply();
const lin = getLinearVelocity(world, body);
const ang = getAngularVelocity(world, body);
assert.equal(active, true);
assert.ok(Math.abs(lin[0]) < 1e-12);
assert.ok(Math.abs(lin[1] - 2) < 1e-12);
assert.ok(Math.abs(ang[2] - 0.5) < 1e-12);
assert.ok(Math.abs(lin[2]) < 1e-12);
assert.ok(Math.abs(ang[0]) < 1e-12);
assert.ok(Math.abs(ang[1]) < 1e-12);
console.log(active, lin.map((x) => Number(x.toFixed(4))), ang.map((x) => Number(x.toFixed(4))));
```
**Out[1]=**
```text
true [0,2,0] [0,0,0.5]
```

### Scope

With `frame: 'world'`, the Twist command is applied directly in world axes regardless of body orientation, and expires after `timeout` seconds.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'kinematic-velocity',
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
});
const ctrl = createRos2VelocityController(world, body, { frame: 'world', timeout: 0.2 });
ctrl.receive(ros2Twist(0, [3, 0, 0], [0, 0, 0]).data);
assert.equal(ctrl.apply(), true);
assert.deepEqual(getLinearVelocity(world, body), [3, 0, 0]);
step(world, 0.25);
const afterTimeout = ctrl.apply();
const stoppedVel = getLinearVelocity(world, body);
assert.equal(afterTimeout, false);
assert.deepEqual(stoppedVel, [0, 0, 0]);
console.log(afterTimeout, stoppedVel);
```
**Out[2]=**
```text
false [0,0,0]
```

### Properties and Relations

Calling `stop()` immediately zeros both linear and angular velocity and clears the stored command so the next `apply()` returns `false`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
const ctrl = createRos2VelocityController(world, body);
ctrl.receive(ros2Twist(0, [1, 2, 3], [0.1, 0.2, 0.3]).data);
assert.equal(ctrl.apply(), true);
ctrl.stop();
assert.deepEqual(getLinearVelocity(world, body), [0, 0, 0]);
assert.deepEqual(getAngularVelocity(world, body), [0, 0, 0]);
const again = ctrl.apply();
assert.equal(again, false);
console.log(getLinearVelocity(world, body), again);
```
**Out[3]=**
```text
[0,0,0] false
```

### Possible Issues

Attaching to a dynamic body throws a `TypeError`, and a zero `timeout` throws a `RangeError`.

**In[4]:=**
```ts
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const dyn = addBody(w3, { type: 'dynamic', mass: 1 });
const kin = addBody(w3, { type: 'kinematic-velocity' });
let badBody = false;
let badTimeout = false;
try {
  createRos2VelocityController(w3, dyn);
} catch (err) {
  badBody = err instanceof TypeError;
}
try {
  createRos2VelocityController(w3, kin, { timeout: 0 });
} catch (err) {
  badTimeout = err instanceof RangeError;
}
assert.equal(badBody, true);
assert.equal(badTimeout, true);
console.log(badBody, badTimeout);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2Twist`](ros2Twist.md), [`readRos2Twist`](readRos2Twist.md), and [`createRos2Bridge`](createRos2Bridge.md).

[`ros2Twist`](ros2Twist.md) · [`readRos2Twist`](readRos2Twist.md) · [`createRos2Bridge`](createRos2Bridge.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/velocity.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/velocity.ts#L14)

<!-- END GENERATED -->
