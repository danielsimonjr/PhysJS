[PhysJS Reference](../../index.md) / [ROS 2](index.md) / ros2VehicleInput

# ros2VehicleInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/ros2/chrono.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/chrono.ts#L139)

**Usage**

```ts
ros2VehicleInput(data, gear, clutch?)
```

`ros2VehicleInput(data, gear, clutch?)` decodes a `chrono_ros_interfaces/msg/DriverInputs` CDR payload `data` via `readRos2DriverInputs` and maps it to a PhysJS `VehicleInput` object with the caller-selected `gear` and optional clutch convention.

## Import

```ts
import { ros2VehicleInput } from '@danielsimonjr/physjs';
```

## Details

- Maps `input.steering -> steering`, `input.throttle -> throttle`, `input.braking -> brake`, and attaches the caller-supplied `gear` (since Chrono's `DriverInputs` message carries no gear field).
- `clutch` defaults to `'omit'` (omits the `clutch` property from the returned `VehicleInput`). Passing `'engagement'` forwards `input.clutch` directly (`1` = engaged); passing `'pedal'` inverts it to `1 - input.clutch` (`1` = pedal pressed / disengaged).
- Throws a `TypeError` (`'invalid clutch convention'`) if `clutch` is not `'omit'`, `'engagement'`, or `'pedal'`, and propagates any `TypeError` / `RangeError` thrown by `readRos2DriverInputs(data)`.

### TypeScript signatures

```ts
function ros2VehicleInput(data: Uint8Array, gear: VehicleInput['gear'], clutch?: 'omit' | 'engagement' | 'pedal'): VehicleInput
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ros2DriverInputs, ros2VehicleInput } from '@danielsimonjr/physjs';
```

### Basic Examples

Convert a `DriverInputs` payload into a `VehicleInput` in gear `1` with default `clutch = 'omit'`.

**In[1]:=**
```ts
const data = ros2DriverInputs(0.5, { steering: 0.3, throttle: 0.6, braking: 0.1, clutch: 0.4 }).data;
const vi = ros2VehicleInput(data, 1);
assert.equal(vi.steering, 0.3);
assert.equal(vi.throttle, 0.6);
assert.equal(vi.brake, 0.1);
assert.equal(vi.gear, 1);
assert.equal('clutch' in vi, false);
console.log(vi);
```
**Out[1]=**
```text
{"steering":0.3,"throttle":0.6,"brake":0.1,"gear":1}
```

### Scope

Compare `'engagement'` vs. `'pedal'` clutch conventions on the same `DriverInputs` payload.

**In[2]:=**
```ts
const data = ros2DriverInputs(1, { steering: 0, throttle: 0.5, braking: 0, clutch: 0.25 }).data;
const engaged = ros2VehicleInput(data, 2, 'engagement');
const pedal = ros2VehicleInput(data, 2, 'pedal');
assert.equal(engaged.clutch, 0.25);
assert.equal(pedal.clutch, 0.75);
console.log(engaged.clutch, pedal.clutch);
```
**Out[2]=**
```text
0.25 0.75
```

### Properties and Relations

For any `clutch` value in `[0, 1]`, the `'engagement'` and `'pedal'` clutch outputs sum to `1`.

**In[3]:=**
```ts
const data = ros2DriverInputs(0, { steering: -0.2, throttle: 0, braking: 0.5, clutch: 0.35 }).data;
const a = ros2VehicleInput(data, -1, 'engagement');
const b = ros2VehicleInput(data, -1, 'pedal');
assert.ok(Math.abs(a.clutch + b.clutch - 1) < 1e-12);
assert.equal(a.gear, -1);
assert.equal(a.brake, 0.5);
console.log(a.clutch + b.clutch, a.gear);
```
**Out[3]=**
```text
1 -1
```

### Possible Issues

Passing an unrecognized `clutch` convention string throws a `TypeError`.

**In[4]:=**
```ts
const data = ros2DriverInputs(0, { steering: 0, throttle: 0, braking: 0, clutch: 0 }).data;
let threw = false;
try {
  ros2VehicleInput(data, 1, 'auto');
} catch (err) {
  threw = err instanceof TypeError;
}
assert.equal(threw, true);
console.log(threw);
```
**Out[4]=**
```text
true
```

## See Also

See [`ros2DriverInputs`](ros2DriverInputs.md), [`readRos2DriverInputs`](readRos2DriverInputs.md), and [`applyVehicle`](../vehicles/applyVehicle.md).

[`ros2DriverInputs`](ros2DriverInputs.md) · [`readRos2DriverInputs`](readRos2DriverInputs.md) · [`applyVehicle`](../vehicles/applyVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [ROS 2 category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/ros2/chrono.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/ros2/chrono.ts#L139)

<!-- END GENERATED -->
