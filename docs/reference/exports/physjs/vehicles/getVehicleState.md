[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleState

# getVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:416`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L416)

**Usage**

```ts
getVehicleState(vehicle)
```

`getVehicleState(vehicle)` returns a detached snapshot of an inertial vehicle's evolving `VehicleState` (`wheelSpeeds`, `wheelAngles`, and when configured, `powertrain`, `shaftDrive`, `spinAxes`, `bristles`, and `relaxedSlip`).

## Import

```ts
import { getVehicleState } from '@danielsimonjr/physjs';
```

## Details

- Requires an inertial vehicle (`vehicle.state` exists, which is initialized when `tire` and its required `wheelInertia` are configured); calling it on a vehicle without a `tire` model throws `RangeError("wheel state requires an inertial vehicle")`.
- Returns fresh plain arrays copied from internal typed buffers (`wheelSpeeds` in rad/s, `wheelAngles` in rad) and copies of any optional `powertrain`, `shaftDrive`, `spinAxes`, `bristles`, or `relaxedSlip` sub-states.
- Mutating the returned object or arrays does not affect the live vehicle.

### TypeScript signatures

```ts
function getVehicleState(vehicle: Vehicle): VehicleState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyVehicle, createVehicle, createWorld, getVehicleState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial and post-step wheel speeds and angles from an inertial vehicle.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 0.72, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 }
});
const s0 = getVehicleState(vehicle);
applyVehicle(world, vehicle, { throttle: 0.5, brake: 0, steering: 0, gear: 1 }, 0.02);
step(world, 0.02);
const s1 = getVehicleState(vehicle);
assert.deepEqual(s0.wheelSpeeds, [0, 0, 0, 0]);
assert.ok(s1.wheelSpeeds[0] > 0 && s1.wheelAngles[0] > 0);
console.log(s0.wheelSpeeds.length, s1.wheelSpeeds[0] > 0, s1.wheelAngles[0] > 0);
```
**Out[1]=**
```text
4 true true
```

### Scope

Includes `powertrain` state automatically when the vehicle has an automatic transmission.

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
const state = getVehicleState(vehicle);
assert.equal(state.powertrain.gear, 1);
assert.equal(state.wheelAngles.length, 4);
console.log(state.powertrain.gear, state.wheelAngles.length);
```
**Out[2]=**
```text
1 4
```

### Properties and Relations

The returned arrays are copies: mutating them leaves the vehicle's internal state intact.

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
const copy = getVehicleState(vehicle);
copy.wheelSpeeds[0] = 999;
const fresh = getVehicleState(vehicle);
assert.equal(fresh.wheelSpeeds[0], 0);
console.log(copy.wheelSpeeds[0], fresh.wheelSpeeds[0]);
```
**Out[3]=**
```text
999 0
```

### Possible Issues

Calling `getVehicleState` on a non-inertial vehicle throws `RangeError`.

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
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
let errName = '';
try { getVehicleState(vehicle); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setVehicleState`](setVehicleState.md) to restore a snapshot and [`createVehicle`](createVehicle.md) to enable inertial wheels.

[`setVehicleState`](setVehicleState.md) · [`createVehicle`](createVehicle.md) · [`applyVehicle`](applyVehicle.md) · [`setPowertrainState`](setPowertrainState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L416`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L416)

<!-- END GENERATED -->
