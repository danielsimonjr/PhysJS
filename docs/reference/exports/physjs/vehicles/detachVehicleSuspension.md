[PhysJS Reference](../../index.md) / [Vehicles](index.md) / detachVehicleSuspension

# detachVehicleSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:621`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-suspension.ts#L621)

**Usage**

```ts
detachVehicleSuspension(world, vehicle)
```

`detachVehicleSuspension(world, vehicle)` removes all rigid bodies and joints belonging to the vehicle's physical suspension, steering rack/column, anti-roll bars, or rocker-bogie linkage from `world` while keeping `vehicle.chassis` intact.

## Import

```ts
import { detachVehicleSuspension } from '@danielsimonjr/physjs';
```

## Details

- Requires a vehicle with physical carriers (`vehicle.struts` or `vehicle.rockerBogie`); calling it on a raycast-only vehicle throws `RangeError("vehicle has no unsprung carriers")`.
- Validates intact carriers via `checkStruts(world, vehicle)` first, then removes steering column bodies (in reverse order), Pitman arm, steering rack body, and every unique body in `vehicle.struts` (or delegates to `detachRockerBogie`). Removing those bodies also removes their attached joints.
- Because the suspension handles are now removed from `world`, subsequent calls to `getVehicleSuspensionState`, `applyVehicle`, or a second `detachVehicleSuspension` on that same `vehicle` will throw `RangeError`.

### TypeScript signatures

```ts
function detachVehicleSuspension(world: World, vehicle: Vehicle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, createVehicle, createWorld, detachVehicleSuspension, getBodyType, getJoint, getVehicleSuspensionState } from '@danielsimonjr/physjs';
```

### Basic Examples

Detach physical suspension carriers from the world while keeping the chassis body alive.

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
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
const beforeCount = bodyCount(world);
detachVehicleSuspension(world, vehicle);
const afterCount = bodyCount(world);
assert.equal(beforeCount, 5);
assert.equal(afterCount, 1);
const chassisType = getBodyType(world, chassis);
assert.equal(chassisType, 'dynamic');
console.log(beforeCount, afterCount, chassisType);
```
**Out[1]=**
```text
5 1 dynamic
```

### Scope

Also removes steering rack and anti-roll bar bodies cleanly in one call.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: {
    ...suspOpts,
    steering: steerOpts,
    antiRoll: { front: { lever: 0.25, drop: 0.12, mass: 2, inertia: [0.02, 0.02, 0.02], stiffness: 500, damping: 10 } }
  }
});
const before = bodyCount(world);
detachVehicleSuspension(world, vehicle);
const after = bodyCount(world);
assert.equal(before, 8);
assert.equal(after, 1);
console.log(before, after);
```
**Out[2]=**
```text
8 1
```

### Properties and Relations

Save the four strut joint handles before detaching the suspension. Verify that the world no longer has a joint for any of these handles.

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
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
const joints = getVehicleSuspensionState(world, vehicle).map((strut) => strut.joint);
assert.equal(joints.length, 4);
assert.ok(joints.every((joint) => getJoint(world, joint) !== undefined));
detachVehicleSuspension(world, vehicle);
const remaining = joints.filter((joint) => getJoint(world, joint) !== undefined).length;
assert.equal(remaining, 0);
console.log(joints.length, remaining);
```
**Out[3]=**
```text
4 0
```

### Possible Issues

Detaching a raycast-only vehicle or calling `detachVehicleSuspension` twice throws `RangeError`.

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
const c1 = addBody(world, { type: 'dynamic', mass: 1200, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const rayVeh = createVehicle(world, c1, baseVehicleOptions);
const c2 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [5, 1, 0] });
const physVeh = createVehicle(world, c2, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
detachVehicleSuspension(world, physVeh);
const errs = [];
for (const fn of [
  () => detachVehicleSuspension(world, rayVeh),
  () => detachVehicleSuspension(world, physVeh)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`setVehicleEnabled`](setVehicleEnabled.md) to pause without removing bodies, and [`getVehicleSuspensionState`](getVehicleSuspensionState.md) to inspect active carriers.

[`setVehicleEnabled`](setVehicleEnabled.md) · [`getVehicleSuspensionState`](getVehicleSuspensionState.md) · [`createVehicle`](createVehicle.md) · [`removeBody`](../world/removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L621`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-suspension.ts#L621)

<!-- END GENERATED -->
