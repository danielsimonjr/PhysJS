[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Odometry

# ros2Odometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/messages.ts#L214)

**Usage**

```ts
ros2Odometry(world, link)
```

`ros2Odometry(world, link)` encodes the pose and body-frame linear and angular velocities of `link.body` in 3-D `world` at `world.time` into a `nav_msgs/msg/Odometry` `Ros2Message`.

## Import

```ts
import { ros2Odometry } from '@danielsimonjr/physjs';
```

## Details

- `link` is a `Ros2Transform` (`{ parent, child, body }`). The header `frame_id` is set to `link.parent`, and `child_frame_id` is set to `link.child`. Both must be valid distinct ROS frame IDs and `world.dims` must equal `3`, otherwise a `RangeError` is thrown.
- Encodes the body's world pose via `writePose` (reordering PhysJS internal `[w, x, y, z]` unit quaternions with angles in radians to ROS 2 `[x, y, z, w]` order), followed by 36 zero `float64` pose covariance entries.
- Transforms both world linear velocity (`getLinearVelocity`) and world angular velocity (`getAngularVelocity`, rad/s) into `link.child`'s body-local frame via `directionToLocal(p, ...)`, followed by 36 zero `float64` twist covariance entries.
- Uses `world.time` as the header timestamp and returns `{ type: 'nav_msgs/msg/Odometry', stamp, data }`.

### TypeScript signatures

```ts
function ros2Odometry(world: World, link: Ros2Transform): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, ros2Odometry } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode odometry for a 3-D body rotated `+pi/2` rad about `+z` and moving along world `+y`, verifying the twist linear velocity is rotated into body-local `+x`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 2,
  position: [3, 4, 0],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  linearVelocity: [0, 5, 0],
  angularVelocity: [0, 0, 2],
});
const msg = ros2Odometry(world, { parent: 'odom', child: 'base_link', body });
assert.equal(msg.type, 'nav_msgs/msg/Odometry');
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const twistOff = msg.data.byteLength - 36 * 8 - 6 * 8;
const lin = [v.getFloat64(twistOff, true), v.getFloat64(twistOff + 8, true), v.getFloat64(twistOff + 16, true)];
const ang = [v.getFloat64(twistOff + 24, true), v.getFloat64(twistOff + 32, true), v.getFloat64(twistOff + 40, true)];
assert.ok(Math.abs(lin[0] - 5) < 1e-12);
assert.ok(Math.abs(lin[1]) < 1e-12);
assert.ok(Math.abs(lin[2]) < 1e-12);
assert.ok(Math.abs(ang[2] - 2) < 1e-12);
assert.ok(Math.abs(ang[0]) < 1e-12);
assert.ok(Math.abs(ang[1]) < 1e-12);
console.log(lin.map((x) => Number(x.toFixed(4))), ang.map((x) => Number(x.toFixed(4))));
```
**Out[1]=**
```text
[5,0,0] [0,0,2]
```

### Scope

Verify that the encoded orientation uses ROS 2 `[x, y, z, w]` quaternion order and that the 36-element twist covariance is zero-filled.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [1, 2, 3],
  rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
});
const msg = ros2Odometry(world, { parent: 'odom', child: 'base', body });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const twistCovOff = msg.data.byteLength - 36 * 8;
const poseOff = twistCovOff - 6 * 8 - 36 * 8 - 7 * 8;
const q = [v.getFloat64(poseOff + 24, true), v.getFloat64(poseOff + 32, true), v.getFloat64(poseOff + 40, true), v.getFloat64(poseOff + 48, true)];
let covZeros = 0;
for (let i = 0; i < 36; i++) if (v.getFloat64(twistCovOff + i * 8, true) === 0) covZeros++;
assert.ok(Math.abs(q[1] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(q[3] - Math.SQRT1_2) < 1e-12);
assert.equal(covZeros, 36);
assert.ok(Math.abs(q[0]) < 1e-12);
assert.ok(Math.abs(q[2]) < 1e-12);
console.log(q.map((x) => Number(x.toFixed(4))), covZeros);
```
**Out[2]=**
```text
[0,0.7071,0,0.7071] 36
```

### Properties and Relations

The `stamp` advances with `world.time` and the message embeds directly in an MCAP stream via `encodeRos2Mcap`.

**In[3]:=**
```ts
import { encodeRos2Mcap, step } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [2, 0, 0] });
step(world, 0.5);
const msg = ros2Odometry(world, { parent: 'odom', child: 'base', body });
const mcap = encodeRos2Mcap([{ topic: '/odom', message: msg }]);
assert.equal(msg.stamp, 500000000n);
assert.ok(mcap.byteLength > msg.data.byteLength);
console.log(msg.stamp, mcap.byteLength > msg.data.byteLength);
```
**Out[3]=**
```text
500000000n true
```

### Possible Issues

Calling `ros2Odometry` on a 2-D world or with identical `parent` and `child` frame IDs throws a `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const b2 = addBody(w2, { type: 'static' });
let dim2 = false;
let same = false;
try {
  ros2Odometry(w2, { parent: 'odom', child: 'base', body: b2 });
} catch (err) {
  dim2 = err instanceof RangeError;
}
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b3 = addBody(w3, { type: 'static' });
try {
  ros2Odometry(w3, { parent: 'odom', child: 'odom', body: b3 });
} catch (err) {
  same = err instanceof RangeError;
}
assert.equal(dim2, true);
assert.equal(same, true);
console.log(dim2, same);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2Transforms`](ros2Transforms.md), [`ros2BodyState`](ros2BodyState.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2Transforms`](ros2Transforms.md) · [`ros2BodyState`](ros2BodyState.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/messages.ts#L214)

<!-- END GENERATED -->
