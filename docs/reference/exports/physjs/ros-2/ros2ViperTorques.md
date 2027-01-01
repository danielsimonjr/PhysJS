[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperTorques

# ros2ViperTorques

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L62)

**Usage**

```ts
ros2ViperTorques(state, speeds)
```

`ros2ViperTorques(state, speeds)` evaluates the linear DC-motor torque-speed curve for all four Viper rover wheels given a `Ros2ViperState` and 4-element forward wheel angular `speeds` (rad/s), returning an array of four wheel torques in N m.

## Import

```ts
import { ros2ViperTorques } from '@danielsimonjr/physjs';
```

## Details

- Validates `state` via `ros2ViperState(state)` and validates `speeds` as four finite numbers (`RangeError('expected four finite wheel values')`).
- For each wheel `i` (`0..3`) with `top = state.noLoadSpeed[i]` (rad/s) and `stall = state.stallTorque[i]` (N m): returns `0` when `speeds[i] >= top`, returns `stall` when `speeds[i] <= 0`, and linearly interpolates `stall * ((top - speeds[i]) / top)` for `0 < speeds[i] < top`.
- Positive `speeds` correspond to forward wheel rotation (rad/s); used internally by `applyRos2ViperDriver` to compute effort commands for the four wheel hinges.

### TypeScript signatures

```ts
function ros2ViperTorques(state: Ros2ViperState, speeds: readonly number[]): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2ViperState, ros2ViperTorques } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate default Viper DC-motor wheel torques at rest, half no-load speed, full no-load speed, and reverse speed.

**In[1]:=**
```ts
const state = ros2ViperState();
const top = Math.PI;
const torques = ros2ViperTorques(state, [0, top / 2, top, -1]);
assert.equal(torques[0], 300);
assert.ok(Math.abs(torques[1] - 150) < 1e-12);
assert.equal(torques[2], 0);
assert.equal(torques[3], 300);
console.log(torques);
```
**Out[1]=**
```text
[300,150,0,300]
```

### Scope

Per-wheel `stallTorque` and `noLoadSpeed` curves are evaluated independently across the four wheels.

**In[2]:=**
```ts
const state = {
  steering: [0, 0, 0, 0],
  lifting: 0,
  stallTorque: [100, 200, 300, 400],
  noLoadSpeed: [2, 4, 6, 8],
};
const torques = ros2ViperTorques(state, [1, 1, 3, 10]);
assert.deepEqual(torques, [50, 150, 150, 0]);
console.log(torques);
```
**Out[2]=**
```text
[50,150,150,0]
```

### Properties and Relations

Wheel torque is monotonically non-increasing in forward speed and bounded within `[0, stallTorque[i]]`.

**In[3]:=**
```ts
const state = ros2ViperState();
const tSlow = ros2ViperTorques(state, [0.5, 0.5, 0.5, 0.5]);
const tFast = ros2ViperTorques(state, [2.0, 2.0, 2.0, 2.0]);
assert.ok(tSlow[0] > tFast[0]);
assert.ok(tFast[0] > 0 && tSlow[0] < 300);
assert.equal(Number(tSlow[0].toFixed(2)), 252.25);
assert.equal(Number(tFast[0].toFixed(2)), 109.01);
console.log(Number(tSlow[0].toFixed(2)), Number(tFast[0].toFixed(2)));
```
**Out[3]=**
```text
252.25 109.01
```

### Possible Issues

Passing fewer than 4 wheel speeds, or a non-finite speed, throws a `RangeError`.

**In[4]:=**
```ts
const state = ros2ViperState();
let badLen = false;
let badNan = false;
try {
  ros2ViperTorques(state, [0, 0, 0]);
} catch (err) {
  badLen = err instanceof RangeError;
}
try {
  ros2ViperTorques(state, [0, Number.NaN, 0, 0]);
} catch (err) {
  badNan = err instanceof RangeError;
}
assert.equal(badLen, true);
assert.equal(badNan, true);
console.log(badLen, badNan);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2ViperState`](ros2ViperState.md), [`applyRos2ViperDriver`](applyRos2ViperDriver.md), and [`ros2ViperControl`](ros2ViperControl.md).

[`ros2ViperState`](ros2ViperState.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`ros2ViperControl`](ros2ViperControl.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover-drive.ts#L62)

<!-- END GENERATED -->
