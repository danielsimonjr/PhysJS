[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2ViperDriver

# ros2ViperDriver

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/rover.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/rover.ts#L46)

**Usage**

```ts
ros2ViperDriver(time, input)
```

`ros2ViperDriver(time, input)` encodes a `Ros2ViperDriver` command (`{ steering, lifting }`, with up to 4 wheel steering angles in radians and a suspension lifting target in radians) into an encapsulated XCDR1 `chrono_ros_interfaces/msg/ViperDriver` `Ros2Message`.

## Import

```ts
import { ros2ViperDriver } from '@danielsimonjr/physjs';
```

## Details

- `input.steering` is a bounded sequence of at most `4` `{ wheelId, angle }` entries, where `wheelId` is an integer in `0..4` (`0` = left front, `1` = right front, `2` = left back, `3` = right back, `4` = all wheels) and `angle` is a finite `float64` steering angle in radians.
- `input.lifting` is a finite `float64` suspension lift angle in radians.
- Throws `RangeError('rover id or sequence out of range')` if `steering.length > 4` or any `wheelId` is not an integer in `0..4`, and throws `RangeError('expected finite ROS sample')` if any angle or `lifting` is non-finite.
- Note that `ros2ViperDriver` does not clamp `angle` to `[-pi/6, pi/6]`; only `ros2ViperState` clamps, and it decodes `ViperDCMotorControl` payloads (`ros2ViperControl`), not `ViperDriver` payloads.

### TypeScript signatures

```ts
function ros2ViperDriver(time: number, input: Ros2ViperDriver): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2ViperDriver, ros2ViperDriver } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode a Viper steering and lifting command and round-trip it with `readRos2ViperDriver`.

**In[1]:=**
```ts
const msg = ros2ViperDriver(1.0, {
  steering: [
    { wheelId: 0, angle: 0.2 },
    { wheelId: 1, angle: -0.2 },
  ],
  lifting: 0.15,
});
assert.equal(msg.type, 'chrono_ros_interfaces/msg/ViperDriver');
assert.equal(msg.stamp, 1000000000n);
const decoded = readRos2ViperDriver(msg.data);
assert.equal(decoded.steering.length, 2);
assert.deepEqual(decoded.steering[0], { angle: 0.2, wheelId: 0 });
assert.equal(decoded.lifting, 0.15);
console.log(decoded.steering.length, decoded.lifting);
```
**Out[1]=**
```text
2 0.15
```

### Scope

Use broadcast `wheelId: 4` (all wheels) or an empty `steering` list to adjust lifting only.

**In[2]:=**
```ts
const allWheels = readRos2ViperDriver(ros2ViperDriver(0.5, { steering: [{ wheelId: 4, angle: 0.3 }], lifting: 0 }).data);
const liftOnly = readRos2ViperDriver(ros2ViperDriver(0.5, { steering: [], lifting: -0.1 }).data);
assert.deepEqual(allWheels, { steering: [{ angle: 0.3, wheelId: 4 }], lifting: 0 });
assert.deepEqual(liftOnly, { steering: [], lifting: -0.1 });
console.log(allWheels.steering[0].wheelId, liftOnly.steering.length, liftOnly.lifting);
```
**Out[2]=**
```text
4 0 -0.1
```

### Properties and Relations

`readRos2ViperDriver(ros2ViperDriver(t, input).data)` recovers every steering entry and `lifting` exactly.

**In[3]:=**
```ts
const input = {
  steering: [
    { wheelId: 0, angle: 0.1 },
    { wheelId: 1, angle: 0.1 },
    { wheelId: 2, angle: -0.1 },
    { wheelId: 3, angle: -0.1 },
  ],
  lifting: 0.25,
};
const decoded = readRos2ViperDriver(ros2ViperDriver(2.5, input).data);
assert.equal(decoded.steering.length, 4);
assert.equal(decoded.lifting, 0.25);
assert.deepEqual(decoded.steering.map((s) => s.angle), [0.1, 0.1, -0.1, -0.1]);
assert.deepEqual(decoded.steering.map((s) => s.wheelId), [0, 1, 2, 3]);
console.log(decoded.steering.length, decoded.lifting);
```
**Out[3]=**
```text
4 0.25
```

### Possible Issues

Passing more than 4 steering entries or a `wheelId > 4` throws a `RangeError`.

**In[4]:=**
```ts
let tooMany = false;
let badId = false;
try {
  ros2ViperDriver(0, { steering: Array.from({ length: 5 }, () => ({ wheelId: 0, angle: 0 })), lifting: 0 });
} catch (err) {
  tooMany = err instanceof RangeError;
}
try {
  ros2ViperDriver(0, { steering: [{ wheelId: 5, angle: 0 }], lifting: 0 });
} catch (err) {
  badId = err instanceof RangeError;
}
assert.equal(tooMany, true);
assert.equal(badId, true);
console.log(tooMany, badId);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2ViperDriver`](readRos2ViperDriver.md), [`ros2ViperControl`](ros2ViperControl.md), [`ros2ViperState`](ros2ViperState.md), and [`ros2RoverState`](ros2RoverState.md).

[`readRos2ViperDriver`](readRos2ViperDriver.md) · [`ros2ViperControl`](ros2ViperControl.md) · [`ros2ViperState`](ros2ViperState.md) · [`ros2RoverState`](ros2RoverState.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/rover.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/rover.ts#L46)

<!-- END GENERATED -->
