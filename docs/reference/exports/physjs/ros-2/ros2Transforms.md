[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2Transforms

# ros2Transforms

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/messages.ts:200`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L200)

**Usage**

```ts
ros2Transforms(world, links)
```

`ros2Transforms(world, links)` encodes the current world-to-body 3-D poses of all `links` in `world` at `world.time` into a `tf2_msgs/msg/TFMessage` `Ros2Message`.

## Import

```ts
import { ros2Transforms } from '@danielsimonjr/physjs';
```

## Details

- Each entry in `links` is a `Ros2Transform` (`{ parent, child, body }`). Every `child` frame ID in `links` must be unique (`RangeError('duplicate child frame')` otherwise), and each `parent` and `child` must be a valid non-empty ROS frame ID without leading `'/'` or whitespace (`RangeError('invalid ROS frame ID')`) and must differ (`RangeError('expected a 3D pose and two different frames')`).
- Non-empty `links` require a 3-D `world` (`world.dims === 3`); a 2-D world then throws a `RangeError`.
- Each body's internal PhysJS `[w, x, y, z]` unit quaternion (angles in radians) is reordered to ROS 2 `geometry_msgs/Quaternion` `[x, y, z, w]` (`float64 x, y, z, w`) by `writePose`, alongside its `[x, y, z]` world translation in metres.
- Passing an empty `links` array produces a valid `tf2_msgs/msg/TFMessage` with a zero-length `transforms` sequence (`u32(0)`).

### TypeScript signatures

```ts
function ros2Transforms(world: World, links: readonly Ros2Transform[]): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, ros2Transforms } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a rotated 3-D body pose into a `tf2_msgs/msg/TFMessage` and verify the ROS 2 `[x, y, z, w]` quaternion byte order.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [1, 2, 3],
  rotation: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
});
const msg = ros2Transforms(world, [{ parent: 'odom', child: 'base_link', body: chassis }]);
assert.equal(msg.type, 'tf2_msgs/msg/TFMessage');
assert.equal(msg.stamp, 0n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const count = v.getUint32(4, true);
const base = msg.data.byteLength - 56;
const pos = [v.getFloat64(base, true), v.getFloat64(base + 8, true), v.getFloat64(base + 16, true)];
const q = [v.getFloat64(base + 24, true), v.getFloat64(base + 32, true), v.getFloat64(base + 40, true), v.getFloat64(base + 48, true)];
assert.equal(count, 1);
assert.deepEqual(pos, [1, 2, 3]);
assert.ok(Math.abs(q[0]) < 1e-12);
assert.ok(Math.abs(q[1]) < 1e-12);
assert.ok(Math.abs(q[2] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(q[3] - Math.SQRT1_2) < 1e-12);
console.log(count, pos, q.map((x) => Number(x.toFixed(4))));
```
**Out[1]=**
```text
1 [1,2,3] [0,0,0.7071,0.7071]
```

### Scope

Encode multiple transforms in one `TFMessage`, or an empty list producing an 8-byte header-plus-zero-count payload.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0, 0] });
const b = addBody(world, { type: 'static', position: [2, 0, 0] });
const multi = ros2Transforms(world, [
  { parent: 'world', child: 'link_a', body: a },
  { parent: 'world', child: 'link_b', body: b },
]);
const empty = ros2Transforms(world, []);
const vMulti = new DataView(multi.data.buffer, multi.data.byteOffset, multi.data.byteLength);
const vEmpty = new DataView(empty.data.buffer, empty.data.byteOffset, empty.data.byteLength);
assert.equal(vMulti.getUint32(4, true), 2);
assert.equal(empty.data.byteLength, 8);
assert.equal(vEmpty.getUint32(4, true), 0);
console.log(vMulti.getUint32(4, true), empty.data.byteLength);
```
**Out[2]=**
```text
2 8
```

### Properties and Relations

The `stamp` tracks `world.time` in nanoseconds after stepping the simulation.

**In[3]:=**
```ts
import { step } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [4, 0, 0] });
step(world, 0.25);
const msg = ros2Transforms(world, [{ parent: 'map', child: 'bot', body }]);
assert.equal(msg.stamp, 250000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const x = v.getFloat64(msg.data.byteLength - 56, true);
assert.ok(Math.abs(x - 1) < 1e-12);
console.log(msg.stamp, x);
```
**Out[3]=**
```text
250000000n 1
```

### Possible Issues

Duplicate `child` frame IDs, identical `parent` and `child` names, or 2-D worlds throw a `RangeError`.

**In[4]:=**
```ts
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const b = addBody(w3, { type: 'static' });
let dup = false;
let sameFrame = false;
let dim2 = false;
try {
  ros2Transforms(w3, [
    { parent: 'world', child: 'dup', body: b },
    { parent: 'world', child: 'dup', body: b },
  ]);
} catch (err) {
  dup = err instanceof RangeError;
}
try {
  ros2Transforms(w3, [{ parent: 'world', child: 'world', body: b }]);
} catch (err) {
  sameFrame = err instanceof RangeError;
}
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const b2 = addBody(w2, { type: 'static' });
try {
  ros2Transforms(w2, [{ parent: 'world', child: 'base', body: b2 }]);
} catch (err) {
  dim2 = err instanceof RangeError;
}
assert.equal(dup, true);
assert.equal(sameFrame, true);
assert.equal(dim2, true);
console.log(dup, sameFrame, dim2);
```
**Out[4]=**
```text
true true true
```

## See Also

See [`ros2Odometry`](ros2Odometry.md), [`ros2BodyState`](ros2BodyState.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2Odometry`](ros2Odometry.md) · [`ros2BodyState`](ros2BodyState.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/messages.ts#L200`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/messages.ts#L200)

<!-- END GENERATED -->
