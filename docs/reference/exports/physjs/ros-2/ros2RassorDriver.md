[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2RassorDriver

# ros2RassorDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L60)

**Usage**

```ts
ros2RassorDriver(time, input)
```

`ros2RassorDriver(time, input)` encodes a `Ros2RassorDriver` speed command (`{ wheels, drums, arms }`) at simulation `time` into an encapsulated XCDR1 `chrono_ros_interfaces/msg/RassorDriver` `Ros2Message`.

## Import

```ts
import { ros2RassorDriver } from '@danielsimonjr/physjs';
```

## Details

- `input.wheels` holds up to `4` `{ id, speed }` entries with integer `id` in `0..3` (0 left front, 1 right front, 2 left rear, 3 right rear); `input.drums` and `input.arms` each hold up to `2` `{ id, speed }` entries with integer `id` in `0..1` (0 front, 1 rear).
- Each `speed` is a finite `float64` target angular speed in rad/s. Any non-finite `speed` throws `RangeError('expected finite ROS sample')`.
- Exceeding sequence bounds (`wheels.length > 4`, `drums.length > 2`, `arms.length > 2`) or passing an out-of-range/non-integer `id` throws `RangeError('rover id or sequence out of range')`.
- Pair with `readRos2RassorDriver` to decode or pass `msg.data` directly to `applyRos2RassorDriver`.

### TypeScript signatures

```ts
function ros2RassorDriver(time: number, input: Ros2RassorDriver): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2RassorDriver, ros2RassorDriver } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode wheel, drum, and arm angular speed targets for a RASSOR rover and round-trip them through `readRos2RassorDriver`.

**In[1]:=**
```ts
const msg = ros2RassorDriver(1.5, {
  wheels: [{ id: 0, speed: 2.5 }, { id: 1, speed: 2.5 }],
  drums: [{ id: 0, speed: -4.0 }],
  arms: [{ id: 1, speed: 0.5 }],
});
assert.equal(msg.type, 'chrono_ros_interfaces/msg/RassorDriver');
assert.equal(msg.stamp, 1500000000n);
const decoded = readRos2RassorDriver(msg.data);
assert.equal(decoded.wheels.length, 2);
assert.deepEqual(decoded.drums, [{ speed: -4.0, id: 0 }]);
assert.deepEqual(decoded.arms, [{ speed: 0.5, id: 1 }]);
console.log(decoded.wheels.length, decoded.drums[0].speed, decoded.arms[0].speed);
```
**Out[1]=**
```text
2 -4 0.5
```

### Scope

Empty lists are allowed for any subsystem so a message can address only wheels, only drums, or only arms.

**In[2]:=**
```ts
const msg = ros2RassorDriver(0.25, {
  wheels: [],
  drums: [{ id: 0, speed: 3 }, { id: 1, speed: -3 }],
  arms: [],
});
const decoded = readRos2RassorDriver(msg.data);
assert.equal(decoded.wheels.length, 0);
assert.equal(decoded.drums.length, 2);
assert.equal(decoded.arms.length, 0);
console.log(decoded.wheels.length, decoded.drums.length, decoded.arms.length);
```
**Out[2]=**
```text
0 2 0
```

### Properties and Relations

Encoding all four wheels, two drums, and two arms preserves exact IDs and speeds through `readRos2RassorDriver`.

**In[3]:=**
```ts
const cmd = {
  wheels: [{ id: 0, speed: 1 }, { id: 1, speed: 2 }, { id: 2, speed: 3 }, { id: 3, speed: 4 }],
  drums: [{ id: 0, speed: 5 }, { id: 1, speed: 6 }],
  arms: [{ id: 0, speed: -0.5 }, { id: 1, speed: 0.5 }],
};
const decoded = readRos2RassorDriver(ros2RassorDriver(0, cmd).data);
assert.deepEqual(decoded.wheels.map((w) => w.speed), [1, 2, 3, 4]);
assert.deepEqual(decoded.drums.map((d) => d.speed), [5, 6]);
assert.deepEqual(decoded.arms.map((a) => a.speed), [-0.5, 0.5]);
assert.deepEqual([...decoded.wheels, ...decoded.drums, ...decoded.arms].map((e) => e.id), [0, 1, 2, 3, 0, 1, 0, 1]);
console.log(decoded.wheels.length, decoded.drums.length, decoded.arms.length);
```
**Out[3]=**
```text
4 2 2
```

### Possible Issues

Passing a drum ID `>= 2` or more than `4` wheel entries throws a `RangeError`.

**In[4]:=**
```ts
let badDrumId = false;
let tooManyWheels = false;
try {
  ros2RassorDriver(0, { wheels: [], drums: [{ id: 2, speed: 1 }], arms: [] });
} catch (err) {
  badDrumId = err instanceof RangeError;
}
try {
  ros2RassorDriver(0, {
    wheels: Array.from({ length: 5 }, () => ({ id: 0, speed: 0 })),
    drums: [],
    arms: [],
  });
} catch (err) {
  tooManyWheels = err instanceof RangeError;
}
assert.equal(badDrumId, true);
assert.equal(tooManyWheels, true);
console.log(badDrumId, tooManyWheels);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2RassorDriver`](readRos2RassorDriver.md), [`applyRos2RassorDriver`](applyRos2RassorDriver.md), and [`ros2RoverState`](ros2RoverState.md).

[`readRos2RassorDriver`](readRos2RassorDriver.md) · [`applyRos2RassorDriver`](applyRos2RassorDriver.md) · [`ros2RoverState`](ros2RoverState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/rover.ts#L60)

<!-- END GENERATED -->
