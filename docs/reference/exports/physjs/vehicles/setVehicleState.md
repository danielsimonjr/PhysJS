[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleState

# setVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:430`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L430)

**Usage**

```ts
setVehicleState(vehicle, state)
```

`setVehicleState(vehicle, state)` validates and atomically replaces an inertial vehicle's `wheelSpeeds` (rad/s), `wheelAngles` (rad), and any configured sub-states (`powertrain`, `shaftDrive`, `spinAxes`, `bristles`, `relaxedSlip`).

## Import

```ts
import { setVehicleState } from '@danielsimonjr/physjs';
```

## Details

- Requires an inertial vehicle (`vehicle.state` present); otherwise throws `RangeError("wheel state requires an inertial vehicle")`.
- Accepts only the keys active on that vehicle (`wheelSpeeds`, `wheelAngles`, plus optional `bristles`, `relaxedSlip`, `spinAxes`, `powertrain`, `shaftDrive` when configured); unknown or inactive keys throw `TypeError`. Every active key is required.
- Validates every array length (`wheelSpeeds`/`wheelAngles` must match wheel count) and sub-state before mutating internal buffers, so invalid calls leave the vehicle untouched.

### TypeScript signatures

```ts
function setVehicleState(vehicle: Vehicle, state: VehicleState): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, getVehicleState, setVehicleState } from '@danielsimonjr/physjs';
```

### Basic Examples

Set explicit wheel speeds and spin angles on an inertial vehicle and read them back.

**In[1]:=**
```ts
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 }
});
setVehicleState(vehicle, {
  wheelSpeeds: [10, 10, 12, 12],
  wheelAngles: [0.5, 0.5, 0.6, 0.6]
});
const s = getVehicleState(vehicle);
assert.deepEqual(s.wheelSpeeds, [10, 10, 12, 12]);
assert.deepEqual(s.wheelAngles, [0.5, 0.5, 0.6, 0.6]);
console.log(JSON.stringify(s.wheelSpeeds), JSON.stringify(s.wheelAngles));
```
**Out[1]=**
```text
[10,10,12,12] [0.5,0.5,0.6,0.6]
```

### Scope

Restore both wheel state and nested `powertrain` state together.

**In[2]:=**
```ts
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 },
  automatic: {
    closedThrottle: [[800, -10], [6000, -40]],
    shiftBands: [[1200, 3500], [1600, 4200], [2000, 5000]]
  }
});
setVehicleState(vehicle, {
  wheelSpeeds: [15, 15, 15, 15],
  wheelAngles: [1, 1, 1, 1],
  powertrain: { gear: 2, shiftRemaining: 0, shaftSpeed: 111, engineTorque: 180 }
});
const s = getVehicleState(vehicle);
assert.equal(s.powertrain.gear, 2);
assert.equal(s.wheelSpeeds[0], 15);
console.log(s.powertrain.gear, s.wheelSpeeds[0]);
```
**Out[2]=**
```text
2 15
```

### Properties and Relations

Round-trips identically with `getVehicleState`.

**In[3]:=**
```ts
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 }
});
const target = { wheelSpeeds: [4, 5, 6, 7], wheelAngles: [0.1, 0.2, 0.3, 0.4] };
setVehicleState(vehicle, target);
assert.deepEqual(getVehicleState(vehicle), target);
console.log(JSON.stringify(getVehicleState(vehicle).wheelSpeeds));
```
**Out[3]=**
```text
[4,5,6,7]
```

### Possible Issues

Wrong wheel count, non-finite speed, or unexpected keys throw without partially mutating state.

**In[4]:=**
```ts
const baseVehicleOptions = {
  wheelbase: 2.6,
  track: 1.6,
  radius: 0.35,
  restLength: 0.4,
  anchorY: -0.1,
  stiffness: 28000,
  damping: 3200,
  friction: 1.0,
  cornering: 40000,
  maxSteer: 0.55,
  maxBrakeTorque: 2400,
  frontDrive: 0.5,
  frontBrake: 0.65,
  torqueCurve: [[800, 140], [3500, 240], [6000, 170]],
  gears: [3.4, 2.0, 1.3],
  reverseRatio: 3.5,
  finalDrive: 3.7,
  efficiency: 0.92
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 }
});
const errs = [];
for (const bad of [
  { wheelSpeeds: [1, 2], wheelAngles: [0, 0, 0, 0] },
  { wheelSpeeds: [NaN, 0, 0, 0], wheelAngles: [0, 0, 0, 0] },
  { wheelSpeeds: [0, 0, 0, 0], wheelAngles: [0, 0, 0, 0], powertrain: {} }
]) {
  try { setVehicleState(vehicle, bad); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'TypeError']);
assert.deepEqual(getVehicleState(vehicle).wheelSpeeds, [0, 0, 0, 0]);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError","TypeError"]
```

## See Also

See [`getVehicleState`](getVehicleState.md) to capture checkpoints and [`setPowertrainState`](setPowertrainState.md) for standalone powertrains.

[`getVehicleState`](getVehicleState.md) · [`createVehicle`](createVehicle.md) · [`setPowertrainState`](setPowertrainState.md) · [`applyVehicle`](applyVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L430`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L430)

<!-- END GENERATED -->
