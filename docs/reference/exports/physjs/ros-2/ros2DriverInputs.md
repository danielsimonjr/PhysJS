[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2DriverInputs

# ros2DriverInputs

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/chrono.ts#L99)

**Usage**

```ts
ros2DriverInputs(time, input, frameId?)
```

`ros2DriverInputs(time, input, frameId?)` encodes Chrono vehicle driver controls (`{ steering, throttle, braking, clutch }`) at simulation `time` into an encapsulated XCDR1 `chrono_ros_interfaces/msg/DriverInputs` `Ros2Message`.

## Import

```ts
import { ros2DriverInputs } from '@danielsimonjr/physjs';
```

## Details

- `frameId` defaults to `''` (empty string), matching `chrono_ros_interfaces/DriverInputs` which permits an empty `std_msgs/Header.frame_id` (unlike `stamped` sensor messages, it uses `w.text(frameId)` directly and only rejects embedded NUL characters or non-strings with a `TypeError`).
- Validates control bounds: `steering` must be finite in `[-1, 1]`, and `throttle`, `braking`, and `clutch` must each be finite in `[0, 1]`; any out-of-range or non-finite value throws `RangeError('invalid ROS driver input')`.
- Encodes the header timestamp (`sec`, `nsec`), CDR-aligned `frameId` string, and four little-endian `float64` values `[steering, throttle, braking, clutch]`.
- Pair with `readRos2DriverInputs` to decode the payload or `ros2VehicleInput` to convert directly to a PhysJS `VehicleInput`.

### TypeScript signatures

```ts
function ros2DriverInputs(time: number, input: Ros2DriverInputs, frameId?: string): Ros2Message
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { readRos2DriverInputs, ros2DriverInputs } from '@danielsimonjr/physjs';
```

### Basic Examples

Encode steering, throttle, braking, and clutch commands with default empty `frameId` and round-trip through `readRos2DriverInputs`.

**In[1]:=**
```ts
const msg = ros2DriverInputs(1.5, { steering: -0.25, throttle: 0.8, braking: 0, clutch: 0.1 });
assert.equal(msg.type, 'chrono_ros_interfaces/msg/DriverInputs');
assert.equal(msg.stamp, 1500000000n);
const decoded = readRos2DriverInputs(msg.data);
assert.equal(decoded.frameId, '');
assert.equal(decoded.stamp, 1500000000n);
assert.equal(decoded.steering, -0.25);
assert.equal(decoded.throttle, 0.8);
assert.equal(decoded.braking, 0);
assert.equal(decoded.clutch, 0.1);
console.log(decoded.frameId, decoded.steering, decoded.throttle, decoded.braking, decoded.clutch);
```
**Out[1]=**
```text
-0.25 0.8 0 0.1
```

### Scope

Attach an explicit `frameId` string to the header and verify exact alignment of the four `float64` control fields.

**In[2]:=**
```ts
const msg = ros2DriverInputs(2.0, { steering: 1, throttle: 0, braking: 0.5, clutch: 1 }, 'driver_station');
const decoded = readRos2DriverInputs(msg.data);
assert.equal(decoded.frameId, 'driver_station');
assert.equal(decoded.steering, 1);
assert.equal(decoded.braking, 0.5);
assert.equal(decoded.clutch, 1);
console.log(decoded.frameId, decoded.steering, decoded.braking, decoded.clutch);
```
**Out[2]=**
```text
driver_station 1 0.5 1
```

### Properties and Relations

Boundary values (`steering = -1` or `1`, `throttle/braking/clutch = 0` or `1`) are accepted without clamping.

**In[3]:=**
```ts
const lo = readRos2DriverInputs(ros2DriverInputs(0, { steering: -1, throttle: 0, braking: 0, clutch: 0 }).data);
const hi = readRos2DriverInputs(ros2DriverInputs(0, { steering: 1, throttle: 1, braking: 1, clutch: 1 }).data);
assert.equal(lo.steering, -1);
assert.equal(hi.steering, 1);
assert.equal(hi.throttle, 1);
assert.equal(hi.braking, 1);
assert.equal(hi.clutch, 1);
console.log(lo.steering, hi.steering, hi.throttle);
```
**Out[3]=**
```text
-1 1 1
```

### Possible Issues

Out-of-range steering (`|steering| > 1`) or a negative throttle throws a `RangeError`.

**In[4]:=**
```ts
let badSteer = false;
let badThrottle = false;
try {
  ros2DriverInputs(0, { steering: 1.5, throttle: 0, braking: 0, clutch: 0 });
} catch (err) {
  badSteer = err instanceof RangeError;
}
try {
  ros2DriverInputs(0, { steering: 0, throttle: -0.1, braking: 0, clutch: 0 });
} catch (err) {
  badThrottle = err instanceof RangeError;
}
assert.equal(badSteer, true);
assert.equal(badThrottle, true);
console.log(badSteer, badThrottle);
```
**Out[4]=**
```text
true true
```

## See Also

See [`readRos2DriverInputs`](readRos2DriverInputs.md), [`ros2VehicleInput`](ros2VehicleInput.md), and [`encodeRos2Mcap`](encodeRos2Mcap.md).

[`readRos2DriverInputs`](readRos2DriverInputs.md) · [`ros2VehicleInput`](ros2VehicleInput.md) · [`encodeRos2Mcap`](encodeRos2Mcap.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/ros2/chrono.ts#L99)

<!-- END GENERATED -->
