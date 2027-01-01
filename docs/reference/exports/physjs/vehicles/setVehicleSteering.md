[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleSteering

# setVehicleSteering

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:645`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L645)

**Usage**

```ts
setVehicleSteering(world, vehicle, input)
```

`setVehicleSteering(world, vehicle, input)` updates the physical steering rack (or steering column handwheel) servo target without running a full `applyVehicle` tire evaluation. Positive `input` in `[-1, 1]` steers the front wheels toward chassis `+X`.

## Import

```ts
import { setVehicleSteering } from '@danielsimonjr/physjs';
```

## Details

- Requires a vehicle configured with physical `suspension.steering` (`vehicle.rack`); otherwise throws `RangeError("vehicle has no steering rack")`.
- Validates finite `input` with `|input| <= 1` (`RangeError("Steering outside [-1,1]")`) and checks intact struts via `checkStruts(world, vehicle)`.
- Delegates to `commandRack(world, vehicle, input)`, setting the rack joint servo target to `input * rack.travel` (for a Pitman drive, that value divided by the arm lever length). With a steering column it instead sets the handwheel servo target, and may also command the column's electric assist motor. The target persists across subsequent `step` calls until changed.

### TypeScript signatures

```ts
function setVehicleSteering(world: World, vehicle: Vehicle, input: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, getVehicleSteeringState, setVehicleSteering, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a physical steering rack to half right lock (`0.5`) and verify the target and resulting wheel headings.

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
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vehicle = createVehicle(world, chassis, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: steerOpts }
});
setVehicleSteering(world, vehicle, 0.5);
const targetAfter = getVehicleSteeringState(world, vehicle).target;
for (let i = 0; i < 8; i++) step(world, 0.01);
const st = getVehicleSteeringState(world, vehicle);
assert.ok(Math.abs(targetAfter - 0.5 * st.travel) < 1e-12);
assert.ok(st.left.angle > 0 && st.right.angle > 0);
console.log(Math.abs(targetAfter - 0.5 * st.travel) < 1e-12, st.left.angle > 0);
```
**Out[1]=**
```text
true true
```

### Scope

Negative `input` steers symmetrically toward chassis `-X`.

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
setVehicleSteering(world, vehicle, -0.5);
for (let i = 0; i < 8; i++) step(world, 0.01);
const st = getVehicleSteeringState(world, vehicle);
assert.ok(st.left.angle < 0 && st.right.angle < 0);
console.log(st.left.angle < 0, st.right.angle < 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

With a steering column mounted, `setVehicleSteering` updates `column.target` proportionally to `input`.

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
setVehicleSteering(world, vehicle, 0.5);
const t1 = getVehicleSteeringState(world, vehicle).column.target;
setVehicleSteering(world, vehicle, 1.0);
const t2 = getVehicleSteeringState(world, vehicle).column.target;
assert.ok(t1 !== 0 && Math.abs(t2 - 2 * t1) < 1e-9);
console.log(Math.abs(t2 - 2 * t1) < 1e-9);
```
**Out[3]=**
```text
true
```

### Possible Issues

Out-of-range `input` (`|input| > 1` or `NaN`) or a vehicle without a steering rack throws `RangeError`.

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
const c1 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vRack = createVehicle(world, c1, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: { ...suspOpts, steering: steerOpts } });
const c2 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [5, 1, 0] });
const vNoRack = createVehicle(world, c2, { ...baseVehicleOptions, wheelInertia: 1.2, tire: treadTire, suspension: suspOpts });
const errs = [];
for (const fn of [
  () => setVehicleSteering(world, vRack, 1.2),
  () => setVehicleSteering(world, vRack, NaN),
  () => setVehicleSteering(world, vNoRack, 0.2)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`getVehicleSteeringState`](getVehicleSteeringState.md) to read rack/tie-rod telemetry and [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) for direct torque/pull loading.

[`getVehicleSteeringState`](getVehicleSteeringState.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) · [`applyVehicle`](applyVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L645`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-suspension.ts#L645)

<!-- END GENERATED -->
