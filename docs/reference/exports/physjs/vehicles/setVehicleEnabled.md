[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleEnabled

# setVehicleEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:607`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-suspension.ts#L607)

**Usage**

```ts
setVehicleEnabled(world, vehicle, enabled)
```

`setVehicleEnabled(world, vehicle, enabled)` pauses (`enabled = false`) or resumes (`enabled = true`) the vehicle chassis together with every physical suspension carrier, control arm, anti-roll crank, steering rack/column, Pitman arm, or rocker-bogie body attached to it.

## Import

```ts
import { setVehicleEnabled } from '@danielsimonjr/physjs';
```

## Details

- Validates intact suspension bodies via `checkStruts(world, vehicle)` first, then calls `setBodyEnabled(world, body, enabled)` on `vehicle.chassis`, all steering column/Pitman/rack bodies, every unique body in `vehicle.struts`, and any `vehicle.rockerBogie` bodies.
- Works on both raycast-only vehicles (toggles only `chassis`) and physical-suspension vehicles (toggles the entire assembly together so disabled carriers cannot drift apart from the chassis).
- Throws `RangeError` if any attached carrier body or joint has been detached, and `TypeError` if `enabled` is not a boolean.

### TypeScript signatures

```ts
function setVehicleEnabled(world: World, vehicle: Vehicle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, isBodyEnabled, setVehicleEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

Disable and re-enable a physical-suspension vehicle and confirm the chassis and all four carriers toggle together.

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
setVehicleEnabled(world, vehicle, false);
const offAll = !isBodyEnabled(world, chassis) && vehicle.struts.every((s) => !isBodyEnabled(world, s.body));
setVehicleEnabled(world, vehicle, true);
const onAll = isBodyEnabled(world, chassis) && vehicle.struts.every((s) => isBodyEnabled(world, s.body));
assert.equal(offAll, true);
assert.equal(onAll, true);
console.log(offAll, onAll);
```
**Out[1]=**
```text
true true
```

### Scope

Also toggles physical steering rack bodies alongside the chassis and carriers.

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
  suspension: { ...suspOpts, steering: steerOpts }
});
setVehicleEnabled(world, vehicle, false);
const rackOff = !isBodyEnabled(world, vehicle.rack.body);
setVehicleEnabled(world, vehicle, true);
const rackOn = isBodyEnabled(world, vehicle.rack.body);
assert.equal(rackOff, true);
assert.equal(rackOn, true);
console.log(rackOff, rackOn);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

On a raycast-only vehicle without physical suspension, `setVehicleEnabled` toggles `vehicle.chassis`.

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
const vehicle = createVehicle(world, chassis, baseVehicleOptions);
setVehicleEnabled(world, vehicle, false);
assert.equal(isBodyEnabled(world, chassis), false);
setVehicleEnabled(world, vehicle, true);
assert.equal(isBodyEnabled(world, chassis), true);
console.log(isBodyEnabled(world, chassis));
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling `setVehicleEnabled` against the wrong world throws `RangeError`.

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
try {
  const other = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
  setVehicleEnabled(other, vehicle, false);
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`detachVehicleSuspension`](detachVehicleSuspension.md) to permanently remove suspension bodies and [`setBodyEnabled`](../world/setBodyEnabled.md) for single bodies.

[`detachVehicleSuspension`](detachVehicleSuspension.md) · [`setBodyEnabled`](../world/setBodyEnabled.md) · [`isBodyEnabled`](../world/isBodyEnabled.md) · [`applyVehicle`](applyVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L607`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/vehicle-suspension.ts#L607)

<!-- END GENERATED -->
