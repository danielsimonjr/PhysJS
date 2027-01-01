[PhysJS Reference](../../index.md) / [Vehicles](index.md) / applyVehicle

# applyVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle.ts:1646`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L1646)

**Usage**

```ts
applyVehicle(world, vehicle, input, dt, soil?)
```

`applyVehicle(world, vehicle, input, dt, soil?)` evaluates suspension contact, tire forces, steering, braking, and powertrain/driveline loads for one fixed timestep `dt`, queues the resulting body loads onto the world before `step(world, dt)`, and returns `VehicleTelemetry`.

## Import

```ts
import { applyVehicle } from '@danielsimonjr/physjs';
```

## Details

- Requires an enabled dynamic 3-D chassis and intact, enabled physical carriers when `vehicle.struts` or `vehicle.rockerBogie` is present. Supplying `soil` requires physical suspension or rocker-bogie carriers.
- `input` accepts `throttle` in `[0, 1]`, `brake` in `[0, 1]`, `steering` in `[-1, 1]` (positive steers toward chassis `+X`), `gear` (`"auto"` when a mapped powertrain or shaft drive exists, or integer in `[-1, gears.length]`), and optional `steeringMode`. Other keys are accepted only when the configuration uses them: `clutch` (mapped powertrain, or a shaft-drive converter with lockup), `starter`/`ignition` (`shaftDrive`), `differentialLocks` (`shaftDrive` with a driveline), and `nextSteering` (`spinTransport` without a physical rack).
- Raycasts or evaluates physical carrier / tire contact against road colliders (and/or deformable `soil`), updates inertial wheel speeds/angles and powertrain/driveline state, and queues equal-and-opposite contact/reaction loads atomically.
- Throws `RangeError` for out-of-range controls (`throttle`/`brake` outside `[0, 1]`, `|steering| > 1`, unavailable gear, `"auto"` without powertrain/shaftDrive, non-positive `dt`, or disabled chassis/carriers) and `TypeError` for unknown input keys.

### TypeScript signatures

```ts
function applyVehicle(world: World, vehicle: Vehicle, input: VehicleInput, dt: number, soil?: Soil): VehicleTelemetry
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyVehicle, createVehicle, createWorld, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Place a vehicle over a flat static road. Call `applyVehicle` before `step` and verify that all four wheels contact the road and the chassis moves forward.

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
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
const tel = applyVehicle(world, vehicle, { throttle: 0.6, brake: 0, steering: 0, gear: 1 }, 0.02);
step(world, 0.02);
const vz = getLinearVelocity(world, chassis)[2];
const contacts = tel.wheels.filter((wheel) => wheel.contact !== undefined).length;
assert.equal(contacts, 4);
assert.ok(vz > 0);
console.log(contacts, vz > 0);
```
**Out[1]=**
```text
4 true
```

### Scope

Steer right (`steering: 0.5`) and apply braking (`brake: 0.5`) while reading Ackermann front wheel steer angles from telemetry.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, {
  type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600],
  position: [0, 0.72, 0], linearVelocity: [0, 0, 10]
});
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
const tel = applyVehicle(world, vehicle, { throttle: 0, brake: 0.5, steering: 0.5, gear: 1 }, 0.02);
step(world, 0.02);
const vz = getLinearVelocity(world, chassis)[2];
assert.ok(tel.wheels[0].steering > 0 && tel.wheels[1].steering > tel.wheels[0].steering);
assert.ok(vz < 10);
console.log(tel.wheels[1].steering > tel.wheels[0].steering, vz < 10);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Select neutral (`gear: 0`) on a vehicle with the default driveline. Verify a zero drive ratio, zero drive torque at each wheel, and no forward motion.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 0.72, 0] });
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
const tel = applyVehicle(world, vehicle, { throttle: 1, brake: 0, steering: 0, gear: 0 }, 0.02);
step(world, 0.02);
const vz = getLinearVelocity(world, chassis)[2];
assert.equal(tel.ratio, 0);
for (const wheel of tel.wheels) assert.equal(wheel.driveTorque, 0);
assert.ok(Math.abs(vz) < 1e-12);
console.log(tel.ratio, Math.abs(vz) < 1e-12);
```
**Out[3]=**
```text
0 true
```

### Possible Issues

Requesting `gear: "auto"` without a mapped powertrain or shaft drive, steering outside `[-1, 1]`, or passing unknown keys throws.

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
const errs = [];
for (const inp of [
  { throttle: 0, brake: 0, steering: 0, gear: 'auto' },
  { throttle: 0, brake: 0, steering: 1.5, gear: 1 },
  { throttle: 0, brake: 0, steering: 0, gear: 1, turbo: true }
]) {
  try { applyVehicle(world, vehicle, inp, 0.02); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`createVehicle`](createVehicle.md) to construct the vehicle, [`getVehicleState`](getVehicleState.md) to read inertial wheel states, and [`getVehicleSuspensionState`](getVehicleSuspensionState.md) for physical suspension readback.

[`createVehicle`](createVehicle.md) · [`getVehicleState`](getVehicleState.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle.ts#L1646`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle.ts#L1646)

<!-- END GENERATED -->
