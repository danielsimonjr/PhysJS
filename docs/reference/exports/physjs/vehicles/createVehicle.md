[PhysJS Reference](../../index.md) / [Vehicles](index.md) / createVehicle

# createVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:523`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle.ts#L523)

**Usage**

```ts
createVehicle(world, chassis, options)
```

`createVehicle(world, chassis, options)` validates and detaches a 3-D four-wheel (or multi-axle) vehicle controller bound to a dynamic 3-D `chassis` body, optionally mounting physical suspension carriers, steering racks/columns, anti-roll bars, rocker-bogie linkages, inertial tire states, and mapped powertrains or shaft drivelines.

## Import

```ts
import { createVehicle } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`) and a dynamic `chassis` with positive mass; a non-3-D world or a non-dynamic body throws `RangeError("Expected a dynamic 3D chassis")`.
- Core required parameters include positive `track`, `radius`, `restLength`, `stiffness`, `maxSteer`, `reverseRatio`, `finalDrive`, non-negative `damping`, `friction`, `cornering`, `maxBrakeTorque`, `efficiency` in `[0, 1]`, finite `anchorY`, `torqueCurve`, and `gears`. Standard 2-axle vehicles provide `wheelbase`, `frontDrive`, and `frontBrake`; multi-axle vehicles provide `axles` from which those derive.
- Optional subsystems: `suspension` (requires a tread tire model—`tmeasy`, `tmsimple`, `pac89`, `pac02`, or `chronoFiala`—and creates dynamic unsprung carrier bodies, joints, optional wishbones, MacPherson struts, rear axles/trailing arms, anti-roll bars, and physical steering rack/column), `rockerBogie` (mutually exclusive with `suspension` and `shaftDrive`), `tire` + `wheelInertia` (initializes rolling `vehicle.state`), `automatic` (requires `tire` and creates `vehicle.powertrain`), and `shaftDrive` (2-axle physical shaft driveline).
- Rejects unknown option keys with `TypeError`, and most inconsistent subsystem combinations with `RangeError`; `wheelInertia`, `drivetrainInertia`, or `frictionRule` without `tire` throws `TypeError`. If mounting physical suspension fails midway, the world snapshot is restored cleanly.

### TypeScript signatures

```ts
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions | CVTVehicleOptions | MultiAxleVehicleOptions): Vehicle
function createVehicle(world: World, chassis: BodyHandle, options: VehicleOptions): Vehicle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a 4-wheel raycast vehicle on a dynamic 3-D chassis and inspect its detached options.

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
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
assert.equal(vehicle.chassis, chassis);
assert.equal(vehicle.options.wheelbase, 2.6);
assert.equal(vehicle.options.track, 1.6);
assert.equal(vehicle.struts, undefined);
console.log(vehicle.options.wheelbase, vehicle.options.track, vehicle.struts === undefined);
```
**Out[1]=**
```text
2.6 1.6 true
```

### Scope

Enable physical unsprung suspension carriers and an automatic mapped powertrain.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: suspOpts,
  automatic: {
    closedThrottle: [[800, -10], [6000, -40]],
    shiftBands: [[1200, 3500], [1600, 4200], [2000, 5000]]
  }
});
assert.equal(vehicle.struts.length, 4);
assert.equal(vehicle.powertrain.state.gear, 1);
console.log(vehicle.struts.length, vehicle.powertrain.state.gear);
```
**Out[2]=**
```text
4 1
```

### Properties and Relations

Chassis axes follow `+X` right (positive steering turns toward `+X`), `+Y` up, and `+Z` forward; inertial vehicles initialize `wheelSpeeds` from the chassis forward velocity divided by wheel radius.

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
const chassis = addBody(world, {
  type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600],
  position: [0, 1, 0], linearVelocity: [0, 0, 7]
});
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: { model: 'pacejka', longitudinalStiffness: 90000, lateralStiffness: 60000 }
});
assert.ok(vehicle.state.wheelSpeeds.every((w) => Math.abs(w - 20) < 1e-12));
console.log(vehicle.state.wheelSpeeds.map((w) => Number(w.toFixed(2))).join(','));
```
**Out[3]=**
```text
20,20,20,20
```

### Possible Issues

Using a 2-D world, a static chassis, or an unknown option key throws immediately.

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
const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
const b2 = addBody(w2, { type: 'dynamic', mass: 100, inertia: [10] });
const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const stat = addBody(w3, { type: 'static' });
const dyn = addBody(w3, { type: 'dynamic', mass: 1000, inertia: [400, 1600, 1500] });
const errs = [];
for (const fn of [
  () => createVehicle(w2, b2, baseVehicleOptions),
  () => createVehicle(w3, stat, baseVehicleOptions),
  () => createVehicle(w3, dyn, { ...baseVehicleOptions, extraFlag: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`applyVehicle`](applyVehicle.md) to evaluate and apply forces each step, [`getVehicleState`](getVehicleState.md) for wheel states, and [`getVehicleSuspensionState`](getVehicleSuspensionState.md) for physical carriers.

[`applyVehicle`](applyVehicle.md) · [`getVehicleState`](getVehicleState.md) · [`setVehicleState`](setVehicleState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L523`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle.ts#L523)

<!-- END GENERATED -->
