[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleSteeringState

# getVehicleSteeringState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:638`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L638)

**Usage**

```ts
getVehicleSteeringState(world, vehicle)
```

`getVehicleSteeringState(world, vehicle)` reads the live physical steering rack (or Pitman linkage), optional steering column/telescope, front left/right tie-rod kinematics and forces, wheel heading angles, toe, pinion torque, and Ackermann closure error.

## Import

```ts
import { getVehicleSteeringState } from '@danielsimonjr/physjs';
```

## Details

- Requires a vehicle configured with physical `suspension.steering` (`vehicle.rack`); otherwise throws `RangeError("vehicle has no steering rack")`. Validates struts and steering joints via `checkStruts`.
- Returns `{ body, joint, travel, pitman?, column?, position, speed, target, force, stopForce, tieForce, pinionAngle, pinionSpeed, pinionTorque, left, right, toe, ackermannError }`.
- Both `left` and `right` (`VehicleTieRodState`) report wheel heading `angle` (rad, positive toward chassis `+X`), kingpin angular `speed` (rad/s), world `inner`/`outer`/`pivot`/`axis`, length `error` (m), world tie-rod `force` (N), and kingpin `torque` (N m). `toe` is `left.angle - right.angle` (rad).

### TypeScript signatures

```ts
function getVehicleSteeringState(world: World, vehicle: Vehicle): VehicleSteeringState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, getVehicleSteeringState, setVehicleSteering, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial straight-ahead steering rack and wheel heading state.

**In[1]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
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
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const steerOpts = {
  span: 0.8,
  mount: [0.02, -0.12],
  arm: [-0.08, 0.02, -0.14],
  pinionRadius: 0.015,
  mass: 4,
  inertia: [0.05, 0.05, 0.05],
  stiffness: 80000,
  damping: 800,
  maxForce: 15000
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: steerOpts }
});
const st = getVehicleSteeringState(world, vehicle);
assert.equal(st.body, vehicle.rack.body);
assert.ok(Math.abs(st.position) < 1e-12);
assert.ok(Math.abs(st.left.angle) < 1e-12 && Math.abs(st.right.angle) < 1e-12);
assert.ok(Math.abs(st.toe) < 1e-12);
console.log(Number(st.position.toFixed(4)), Number(st.left.angle.toFixed(4)), Number(st.toe.toFixed(4)));
```
**Out[1]=**
```text
0 0 0
```

### Scope

After commanding `setVehicleSteering` and stepping, both front uprights turn toward `+X` with nonzero `pinionAngle` and `position`.

**In[2]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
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
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const steerOpts = {
  span: 0.8,
  mount: [0.02, -0.12],
  arm: [-0.08, 0.02, -0.14],
  pinionRadius: 0.015,
  mass: 4,
  inertia: [0.05, 0.05, 0.05],
  stiffness: 80000,
  damping: 800,
  maxForce: 15000
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: steerOpts }
});
setVehicleSteering(world, vehicle, 0.5);
for (let i = 0; i < 10; i++) step(world, 0.01);
const st = getVehicleSteeringState(world, vehicle);
assert.ok(st.left.angle > 0.05 && st.right.angle > 0.05);
assert.ok(Math.abs(st.target - 0.5 * st.travel) < 1e-9);
assert.ok(st.position !== 0 && st.pinionAngle !== 0);
console.log(st.left.angle > 0.05, st.right.angle > 0.05);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

When `suspension.steering.column` is configured, `state.column` exposes handwheel angle, torsion-bar twist, and optional `telescope` state.

**In[3]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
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
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const steerOpts = {
  span: 0.8,
  mount: [0.02, -0.12],
  arm: [-0.08, 0.02, -0.14],
  pinionRadius: 0.015,
  mass: 4,
  inertia: [0.05, 0.05, 0.05],
  stiffness: 80000,
  damping: 800,
  maxForce: 15000
};
const colOpts = {
  length: 0.55,
  pinion: { mass: 0.4, inertia: [0.002, 0.002, 0.001] },
  handwheel: { mass: 1.5, inertia: [0.02, 0.02, 0.03] },
  stiffness: 180,
  damping: 2,
  telescope: {
    sleeve: { mass: 0.6, inertia: [0.004, 0.004, 0.002] },
    length: 0.16,
    limits: [0.10, 0.22],
    stiffness: 4000,
    damping: 80
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: { ...steerOpts, column: colOpts } }
});
const st = getVehicleSteeringState(world, vehicle);
assert.ok(st.column !== undefined && st.column.telescope !== undefined);
assert.ok(Math.abs(st.column.telescope.length - 0.16) < 1e-9);
console.log(st.column !== undefined, Number(st.column.telescope.length.toFixed(2)));
```
**Out[3]=**
```text
true 0.16
```

### Possible Issues

Calling `getVehicleSteeringState` on a vehicle without a physical steering rack throws `RangeError`.

**In[4]:=**
```ts
const treadTire = {
  model: 'tmsimple', width: 0.22, nominalLoad: 4000, maxLoad: 12000,
  referenceFriction: 0.8, radialStiffness: 200000,
  longitudinal: { stiffness: [80000, 140000], peakForce: [4400, 8200], slidingForce: [3400, 6200] },
  lateral: { stiffness: [65000, 110000], peakForce: [4000, 7400], slidingForce: [3200, 5800] }
};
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
const suspOpts = {
  unsprungMass: 25,
  inertia: [1.2, 1.2, 1.2],
  limits: [0.1, 0.55]
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
let errName = '';
try { getVehicleSteeringState(world, vehicle); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setVehicleSteering`](setVehicleSteering.md) to command the rack, [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) and [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) for steering columns.

[`setVehicleSteering`](setVehicleSteering.md) · [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L638`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L638)

<!-- END GENERATED -->
