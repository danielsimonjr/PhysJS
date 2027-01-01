[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperState

# ros2ViperState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover-drive.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/rover-drive.ts#L35)

**Usage**

```ts
ros2ViperState(previous?, bytes?)
```

`ros2ViperState(previous?, bytes?)` creates or updates a persistent `Ros2ViperState` (`{ steering, lifting, stallTorque, noLoadSpeed }`) from an optional prior state and an optional `chrono_ros_interfaces/msg/ViperDCMotorControl` CDR payload `bytes`.

## Import

```ts
import { ros2ViperState } from '@danielsimonjr/physjs';
```

## Details

- When `previous` is omitted, initializes defaults: `steering = [0, 0, 0, 0]` (rad), `lifting = 0` (rad), `stallTorque = [300, 300, 300, 300]` (N m), and `noLoadSpeed = [Math.PI, Math.PI, Math.PI, Math.PI]` (rad/s). When `previous` is provided, copies its 4-element arrays without mutating `previous`.
- When `bytes` is provided, decodes it with `readRos2ViperControl(bytes)`: each steering entry's `angle` (rad) is clamped to `[-Math.PI / 6, Math.PI / 6]` (`+-30` deg) and written to `steering[wheelId]` (or all four elements if `wheelId === 4`), `lifting` is replaced, and `stallTorque[stallTorque.wheelId]` and `noLoadSpeed[noLoadSpeed.wheelId]` are updated.
- Omitting `bytes` validates and returns a fresh copy holding the previous command.
- Throws `RangeError('expected four finite wheel values')` if any array in `previous` does not have 4 finite elements, and throws `RangeError('invalid Viper motor state')` if `lifting` is non-finite, any `|steering[i]| > Math.PI / 6`, any `stallTorque[i] < 0`, or any `noLoadSpeed[i] <= 0`.

### TypeScript signatures

```ts
function ros2ViperState(previous?: Ros2ViperState, bytes?: Uint8Array): Ros2ViperState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2ViperControl, ros2ViperState } from '@danielsimonjr/physjs';
```

### Basic Examples

Initialize default Viper motor state, then apply a `ViperDCMotorControl` CDR frame with broadcast steering (`wheelId: 4`).

**In[1]:=**
```ts
const init = ros2ViperState();
assert.deepEqual(init.steering, [0, 0, 0, 0]);
assert.equal(init.lifting, 0);
assert.deepEqual(init.stallTorque, [300, 300, 300, 300]);
assert.deepEqual(init.noLoadSpeed, [Math.PI, Math.PI, Math.PI, Math.PI]);
const cmd = ros2ViperControl(1, {
  steering: [{ wheelId: 4, angle: 0.25 }],
  lifting: 0.1,
  stallTorque: { wheelId: 0, torque: 240 },
  noLoadSpeed: { wheelId: 0, speed: 4 },
}).data;
const next = ros2ViperState(init, cmd);
assert.deepEqual(next.steering, [0.25, 0.25, 0.25, 0.25]);
assert.equal(next.lifting, 0.1);
assert.deepEqual(next.stallTorque, [240, 300, 300, 300]);
assert.equal(next.noLoadSpeed[0], 4);
console.log(next.steering, next.stallTorque);
```
**Out[1]=**
```text
[0.25,0.25,0.25,0.25] [240,300,300,300]
```

### Scope

Incoming steering angles exceeding `+-Math.PI / 6` radians (`+-30` degrees) are clamped to `+-Math.PI / 6`.

**In[2]:=**
```ts
const cmd = ros2ViperControl(0, {
  steering: [{ wheelId: 0, angle: 1.5 }, { wheelId: 1, angle: -1.5 }],
  lifting: 0,
  stallTorque: { wheelId: 0, torque: 300 },
  noLoadSpeed: { wheelId: 0, speed: Math.PI },
}).data;
const state = ros2ViperState(undefined, cmd);
assert.ok(Math.abs(state.steering[0] - Math.PI / 6) < 1e-12);
assert.ok(Math.abs(state.steering[1] + Math.PI / 6) < 1e-12);
console.log(state.steering.map((x) => Number(x.toFixed(4))));
```
**Out[2]=**
```text
[0.5236,-0.5236,0,0]
```

### Properties and Relations

`ros2ViperState` never mutates `previous`, and calling `ros2ViperState(prev)` without `bytes` returns a fresh copy.

**In[3]:=**
```ts
const s1 = ros2ViperState();
const cmd = ros2ViperControl(0, {
  steering: [{ wheelId: 2, angle: 0.2 }],
  lifting: 0.05,
  stallTorque: { wheelId: 2, torque: 150 },
  noLoadSpeed: { wheelId: 2, speed: 2 },
}).data;
const s2 = ros2ViperState(s1, cmd);
const held = ros2ViperState(s2);
assert.deepEqual(s1.steering, [0, 0, 0, 0]);
assert.deepEqual(held, s2);
assert.notEqual(held.steering, s2.steering);
console.log(s1.steering[2], s2.steering[2], held.steering !== s2.steering);
```
**Out[3]=**
```text
0 0.2 true
```

### Possible Issues

Negative `stallTorque`, non-positive `noLoadSpeed`, or an out-of-range `previous.steering` throws a `RangeError`.

**In[4]:=**
```ts
let negTorque = false;
let zeroSpeed = false;
try {
  ros2ViperState(undefined, ros2ViperControl(0, {
    steering: [],
    lifting: 0,
    stallTorque: { wheelId: 0, torque: -10 },
    noLoadSpeed: { wheelId: 0, speed: 3 },
  }).data);
} catch (err) {
  negTorque = err instanceof RangeError;
}
try {
  ros2ViperState(undefined, ros2ViperControl(0, {
    steering: [],
    lifting: 0,
    stallTorque: { wheelId: 0, torque: 300 },
    noLoadSpeed: { wheelId: 0, speed: 0 },
  }).data);
} catch (err) {
  zeroSpeed = err instanceof RangeError;
}
assert.equal(negTorque, true);
assert.equal(zeroSpeed, true);
assert.throws(() => ros2ViperState({ ...ros2ViperState(), steering: [1, 0, 0, 0] }), RangeError);
console.log(negTorque, zeroSpeed);
```
**Out[4]=**
```text
true true
```

## See Also

See [`ros2ViperTorques`](ros2ViperTorques.md), [`applyRos2ViperDriver`](applyRos2ViperDriver.md), [`ros2ViperControl`](ros2ViperControl.md), and [`readRos2ViperControl`](readRos2ViperControl.md).

[`ros2ViperTorques`](ros2ViperTorques.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md) · [`ros2ViperControl`](ros2ViperControl.md) · [`readRos2ViperControl`](readRos2ViperControl.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover-drive.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/ros2/rover-drive.ts#L35)

<!-- END GENERATED -->
