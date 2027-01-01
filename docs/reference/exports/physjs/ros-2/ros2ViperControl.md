[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperControl

# ros2ViperControl

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/rover.ts#L50)

**Usage**

```ts
ros2ViperControl(time, input)
```

`ros2ViperControl(time, input)` encodes a `Ros2ViperControl` command (`{ steering, lifting, stallTorque, noLoadSpeed }`) into an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDCMotorControl` `Ros2Message`.

## Import

```ts
import { ros2ViperControl } from '@danielsimonjr/physjs';
```

## Details

- Encodes the nested `ViperDriver` fields (`steering` with up to 4 `{ wheelId: 0..4, angle }` entries in radians and `lifting` in radians), followed by `stallTorque` (`float64 torque` in N m, `uint8 wheelId` in `0..3`) and `noLoadSpeed` (`float64 speed` in rad/s, `uint8 wheelId` in `0..3`).
- Unlike `steering`, where `wheelId === 4` broadcasts to all four wheels, `stallTorque.wheelId` and `noLoadSpeed.wheelId` must each be an integer in `0..3`; passing `4` or any out-of-range value throws `RangeError('rover id or sequence out of range')`.
- Non-finite numeric fields or invalid `time` throw a `RangeError`. Negative `torque` or non-positive `speed` are validated when the message is applied via `ros2ViperState` rather than during raw encoding.
- Pair with `readRos2ViperControl` to decode or pass `msg.data` directly to `ros2ViperState(previous, msg.data)`.

### TypeScript signatures

```ts
function ros2ViperControl(time: number, input: Ros2ViperControl): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ViperControl, ros2ViperControl } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a `ViperDCMotorControl` message and decode it back with `readRos2ViperControl`.

**In[1]:=**
```ts
const msg = ros2ViperControl(2.0, {
  steering: [{ wheelId: 4, angle: 0.15 }],
  lifting: 0.05,
  stallTorque: { wheelId: 0, torque: 250 },
  noLoadSpeed: { wheelId: 0, speed: 3.5 },
});
assert.equal(msg.type, 'chrono_ros_interfaces/msg/ViperDCMotorControl');
assert.equal(msg.stamp, 2000000000n);
const decoded = readRos2ViperControl(msg.data);
assert.deepEqual(decoded.stallTorque, { torque: 250, wheelId: 0 });
assert.deepEqual(decoded.noLoadSpeed, { speed: 3.5, wheelId: 0 });
assert.equal(decoded.lifting, 0.05);
console.log(decoded.stallTorque, decoded.noLoadSpeed);
```
**Out[1]=**
```text
{"torque":250,"wheelId":0} {"speed":3.5,"wheelId":0}
```

### Scope

Update motor parameters on different wheels (`wheelId: 2` for stall torque, `wheelId: 3` for no-load speed) with an empty steering list.

**In[2]:=**
```ts
const msg = ros2ViperControl(0.25, {
  steering: [],
  lifting: 0,
  stallTorque: { wheelId: 2, torque: 180 },
  noLoadSpeed: { wheelId: 3, speed: 2.5 },
});
const decoded = readRos2ViperControl(msg.data);
assert.equal(decoded.steering.length, 0);
assert.equal(decoded.stallTorque.wheelId, 2);
assert.equal(decoded.noLoadSpeed.wheelId, 3);
console.log(decoded.stallTorque.wheelId, decoded.noLoadSpeed.wheelId);
```
**Out[2]=**
```text
2 3
```

### Properties and Relations

Feeding `ros2ViperControl(...).data` into `ros2ViperState` updates the addressed wheel's stall torque and no-load speed while preserving defaults on the remaining wheels.

**In[3]:=**
```ts
import { ros2ViperState } from '@danielsimonjr/physjs';
const data = ros2ViperControl(1, {
  steering: [{ wheelId: 1, angle: 0.2 }],
  lifting: 0.1,
  stallTorque: { wheelId: 1, torque: 220 },
  noLoadSpeed: { wheelId: 1, speed: 4 },
}).data;
const next = ros2ViperState(undefined, data);
assert.deepEqual(next.steering, [0, 0.2, 0, 0]);
assert.deepEqual(next.stallTorque, [300, 220, 300, 300]);
assert.deepEqual(next.noLoadSpeed, [Math.PI, 4, Math.PI, Math.PI]);
console.log(next.steering, next.stallTorque);
```
**Out[3]=**
```text
[0,0.2,0,0] [300,220,300,300]
```

### Possible Issues

Using broadcast `wheelId: 4` on `stallTorque` or `noLoadSpeed` throws a `RangeError` (only `0..3` are valid).

**In[4]:=**
```ts
let badTorqueId = false;
let badSpeedId = false;
try {
  ros2ViperControl(0, {
    steering: [],
    lifting: 0,
    stallTorque: { wheelId: 4, torque: 300 },
    noLoadSpeed: { wheelId: 0, speed: 3 },
  });
} catch (err) {
  badTorqueId = err instanceof RangeError;
}
try {
  ros2ViperControl(0, {
    steering: [],
    lifting: 0,
    stallTorque: { wheelId: 0, torque: 300 },
    noLoadSpeed: { wheelId: 4, speed: 3 },
  });
} catch (err) {
  badSpeedId = err instanceof RangeError;
}
assert.equal(badTorqueId, true);
assert.equal(badSpeedId, true);
console.log(badTorqueId, badSpeedId);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2ViperControl`](readRos2ViperControl.md), [`ros2ViperState`](ros2ViperState.md), [`ros2ViperDriver`](ros2ViperDriver.md), and [`applyRos2ViperDriver`](applyRos2ViperDriver.md).

[`readRos2ViperControl`](readRos2ViperControl.md) · [`ros2ViperState`](ros2ViperState.md) · [`ros2ViperDriver`](ros2ViperDriver.md) · [`applyRos2ViperDriver`](applyRos2ViperDriver.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/ros2/rover.ts#L50)

<!-- END GENERATED -->
