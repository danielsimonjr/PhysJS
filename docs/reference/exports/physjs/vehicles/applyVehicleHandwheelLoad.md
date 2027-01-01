[PhysJS Reference](../../index.md) / [Vehicles](index.md) / applyVehicleHandwheelLoad

# applyVehicleHandwheelLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:668`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L668)

**Usage**

```ts
applyVehicleHandwheelLoad(world, vehicle, load)
```

`applyVehicleHandwheelLoad(world, vehicle, load)` applies a one-step driver axial `pull` (N, positive toward the driver) and/or steering `torque` (N m, positive steers right toward `+X`) between the steering handwheel and the chassis.

## Import

```ts
import { applyVehicleHandwheelLoad } from '@danielsimonjr/physjs';
```

## Details

- Requires a physical steering column (`vehicle.rack?.column`), an enabled dynamic chassis, and intact enabled carriers; otherwise throws `RangeError`.
- Accepts `load = { pull?, torque? }` with finite scalars (rejects unknown keys with `TypeError`). When both `pull` and `torque` are zero or omitted, returns immediately with no loads queued.
- Computes the handwheel shaft axis `axis = directionToWorld(bodyPose(world, handwheel), [0, 0, -1])` (pointing toward the driver). Applies equal-and-opposite `pull` force between handwheel and chassis at the handwheel center, and equal-and-opposite pure couple `-Math.sign(column.ratio) * torque * axis` on handwheel and chassis so net vehicle momentum and angular momentum are conserved.

### TypeScript signatures

```ts
function applyVehicleHandwheelLoad(world: World, vehicle: Vehicle, load: { readonly pull?: number; readonly torque?: number; }): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, applyVehicleHandwheelLoad, getVehicleSteeringState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply an axial driver pull (`200 N`) on a telescoping handwheel and verify the telescope extends after stepping.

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
const len0 = getVehicleSteeringState(world, vehicle).column.telescope.length;
applyVehicleHandwheelLoad(world, vehicle, { pull: 200 });
step(world, 0.02);
const len1 = getVehicleSteeringState(world, vehicle).column.telescope.length;
assert.ok(len1 > len0);
console.log(len1 > len0);
```
**Out[1]=**
```text
true
```

### Scope

Apply a positive right-steer handwheel torque (`15 N m`) and observe nonzero handwheel angular speed and torsion-bar twist.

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
applyVehicleHandwheelLoad(world, vehicle, { torque: 15 });
step(world, 0.02);
const col = getVehicleSteeringState(world, vehicle).column;
assert.ok(col.speed > 0 && col.twist > 0);
console.log(col.speed > 0, col.twist > 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Omitting both `pull` and `torque` (or passing zeros) applies no load and leaves the column at rest.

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
applyVehicleHandwheelLoad(world, vehicle, {});
step(world, 0.02);
const col = getVehicleSteeringState(world, vehicle).column;
assert.ok(Math.abs(col.speed) < 1e-12);
console.log(Math.abs(col.speed) < 1e-12);
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling on a vehicle without a steering column, passing unknown keys, or passing non-finite loads throws immediately.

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
const c1 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [0, 1, 0] });
const vCol = createVehicle(world, c1, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: { ...steerOpts, column: colOpts } }
});
const c2 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [5, 1, 0] });
const vNoCol = createVehicle(world, c2, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: steerOpts }
});
const errs = [];
for (const fn of [
  () => applyVehicleHandwheelLoad(world, vNoCol, { torque: 5 }),
  () => applyVehicleHandwheelLoad(world, vCol, { push: 10 }),
  () => applyVehicleHandwheelLoad(world, vCol, { pull: Infinity })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`getVehicleSteeringState`](getVehicleSteeringState.md) to read handwheel/column telemetry and [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) to adjust column length.

[`getVehicleSteeringState`](getVehicleSteeringState.md) · [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) · [`setVehicleSteering`](setVehicleSteering.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L668`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L668)

<!-- END GENERATED -->
