[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2CraneState

# ros2CraneState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:80`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/chrono.ts#L80)

**Usage**

```ts
ros2CraneState(time, motion)
```

`ros2CraneState(time, motion)` encodes hydraulic cylinder extension (`motion.stroke`, m) and extension rate (`motion.speed`, m/s) matching Chrono 10's `ChROSCraneStateHandler` into a `std_msgs/msg/Float64MultiArray` `Ros2Message` labeled `'crane_state'`.

## Import

```ts
import { ros2CraneState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ type: 'std_msgs/msg/Float64MultiArray', stamp, data }` with `layout.dim = [{ label: 'crane_state', size: 2, stride: 2 }]`, `layout.data_offset = 0`, and `data = [motion.stroke, motion.speed]`.
- Accepts any object providing finite `stroke` and `speed` numbers, including the return value of `getHydraulicMotion`.
- Throws a `RangeError` if `time` is negative/non-finite/out of range or if `motion.stroke` or `motion.speed` is non-finite.

### TypeScript signatures

```ts
function ros2CraneState(time: number, motion: Pick<HydraulicMotion, "stroke" | "speed">): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2CraneState } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode cylinder stroke and extension speed into a `'crane_state'` `Float64MultiArray` message.

**In[1]:=**
```ts
const msg = ros2CraneState(0.75, { stroke: 0.35, speed: -0.12 });
assert.equal(msg.type, 'std_msgs/msg/Float64MultiArray');
assert.equal(msg.stamp, 750000000n);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 16;
const values = [v.getFloat64(start, true), v.getFloat64(start + 8, true)];
assert.deepEqual(values, [0.35, -0.12]);
assert.ok(new TextDecoder('latin1').decode(msg.data).includes('crane_state'));
console.log(msg.stamp, values);
```
**Out[1]=**
```text
750000000n [0.35,-0.12]
```

### Scope

Pass the output of `getHydraulicMotion` directly to `ros2CraneState`.

**In[2]:=**
```ts
import { addBody, createWorld, getHydraulicMotion } from '@danielsimonjr/physjs';
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 5, position: [1.5, 0], linearVelocity: [0.4, 0] });
const motion = getHydraulicMotion(world, { bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 1 });
const msg = ros2CraneState(world.time, motion);
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const start = msg.data.byteLength - 16;
const stroke = v.getFloat64(start, true);
const speed = v.getFloat64(start + 8, true);
assert.ok(Math.abs(stroke - 0.5) < 1e-12);
assert.ok(Math.abs(speed - 0.4) < 1e-12);
console.log(stroke, speed);
```
**Out[2]=**
```text
0.5 0.4
```

### Properties and Relations

The encoded layout has `size = 2`, `stride = 2`, `data_offset = 0`, and `data.length = 2`.

**In[3]:=**
```ts
const msg = ros2CraneState(0, { stroke: 0, speed: 0 });
const v = new DataView(msg.data.buffer, msg.data.byteOffset, msg.data.byteLength);
const dataLenOff = 36;
assert.equal(v.getUint32(dataLenOff, true), 2);
assert.equal(v.getUint32(dataLenOff - 4, true), 0);
assert.equal(v.getUint32(dataLenOff - 8, true), 2);
assert.equal(v.getUint32(dataLenOff - 12, true), 2);
console.log(v.getUint32(dataLenOff - 12, true), v.getUint32(dataLenOff, true));
```
**Out[3]=**
```text
2 2
```

### Possible Issues

A non-finite `stroke` or a negative `time` throws a `RangeError`.

**In[4]:=**
```ts
let badVal = false;
let badTime = false;
try {
  ros2CraneState(0, { stroke: Number.POSITIVE_INFINITY, speed: 0 });
} catch (err) {
  badVal = err instanceof RangeError;
}
try {
  ros2CraneState(-1, { stroke: 0, speed: 0 });
} catch (err) {
  badTime = err instanceof RangeError;
}
assert.equal(badVal, true);
assert.equal(badTime, true);
console.log(badVal, badTime);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2ActuatorState`](ros2ActuatorState.md), [`getHydraulicMotion`](../hydraulics/getHydraulicMotion.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`ros2ActuatorState`](ros2ActuatorState.md) · [`getHydraulicMotion`](../hydraulics/getHydraulicMotion.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L80`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/ros2/chrono.ts#L80)

<!-- END GENERATED -->
