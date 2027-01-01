[PhysJS Reference](../../index.md) / [Vehicles](index.md) / getVehicleSuspensionState

# getVehicleSuspensionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:488`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L488)

**Usage**

```ts
getVehicleSuspensionState(world, vehicle)
```

`getVehicleSuspensionState(world, vehicle)` returns per-corner physical suspension geometry and constraint reactions (`VehicleSuspensionState[]`) in wheel order (`[FL, FR, RL, RR]` for 2-axle vehicles), including carrier center/velocity, strut length, compression, spring/stop forces, and any installed linkage or shock telemetry.

## Import

```ts
import { getVehicleSuspensionState } from '@danielsimonjr/physjs';
```

## Details

- Requires a vehicle constructed with physical `suspension` (`vehicle.struts`); otherwise throws `RangeError("vehicle has no unsprung carriers")`. Validates all carrier bodies and joints via `checkStruts` before reading.
- Each returned entry contains `body`, `joint`, world `center` (m), world `velocity` (m/s), axial `length` (m), extension `speed` (m/s), `compression = target - length` (m), `springForce` (N, positive in compression), `stopForce` (N), total world constraint `force` (N), and optional `stops`, `damper`, `linkage` (wishbone), `trailing`, `leaf`, `macPherson`, and `threeLink` states.
- Read-only inspection: safe to call before or after `step(world, dt)`; force fields reflect the last rigid-body solve.

### TypeScript signatures

```ts
function getVehicleSuspensionState(world: World, vehicle: Vehicle): VehicleSuspensionState[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyVehicle, createVehicle, createWorld, getVehicleSuspensionState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect the four physical suspension struts of a vehicle at rest on flat ground.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 0.85, 0] });
const vehicle = createVehicle(world, chassis, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
for (let i = 0; i < 5; i++) {
  applyVehicle(world, vehicle, { throttle: 0, brake: 0, steering: 0, gear: 1 }, 0.02);
  step(world, 0.02);
}
const struts = getVehicleSuspensionState(world, vehicle);
assert.equal(struts.length, 4);
assert.equal(struts[0].center.length, 3);
assert.ok(struts.every((s) => Number.isFinite(s.length) && Number.isFinite(s.compression)));
console.log(struts.length, struts[0].center.length, struts.every((s) => s.length > 0));
```
**Out[1]=**
```text
4 3 true
```

### Scope

Before stepping, `length` equals `initialLength ?? restLength` and `compression` equals `restLength - initialLength`.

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
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1.0, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, initialLength: 0.35 }
});
const struts = getVehicleSuspensionState(world, vehicle);
assert.ok(Math.abs(struts[0].length - 0.35) < 1e-9);
assert.ok(Math.abs(struts[0].compression - 0.05) < 1e-9);
console.log(Number(struts[0].length.toFixed(2)), Number(struts[0].compression.toFixed(2)));
```
**Out[2]=**
```text
0.35 0.05
```

### Properties and Relations

Each entry exposes the live `body` and `joint` handles matching `vehicle.struts`.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1.0, 0] });
const vehicle = createVehicle(world, chassis, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
const struts = getVehicleSuspensionState(world, vehicle);
assert.equal(struts[2].body, vehicle.struts[2].body);
assert.equal(struts[2].joint, vehicle.struts[2].joint);
console.log(struts[2].body === vehicle.struts[2].body, struts[2].joint === vehicle.struts[2].joint);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Calling `getVehicleSuspensionState` on a raycast-only vehicle (without `suspension`) throws `RangeError`.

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
try { getVehicleSuspensionState(world, vehicle); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`getVehicleAntiRollState`](getVehicleAntiRollState.md) for torsion bars, [`getVehicleSteeringState`](getVehicleSteeringState.md) for physical steering, and [`detachVehicleSuspension`](detachVehicleSuspension.md) to remove carriers.

[`getVehicleAntiRollState`](getVehicleAntiRollState.md) · [`getVehicleSteeringState`](getVehicleSteeringState.md) · [`detachVehicleSuspension`](detachVehicleSuspension.md) · [`setVehicleEnabled`](setVehicleEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L488`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L488)

<!-- END GENERATED -->
