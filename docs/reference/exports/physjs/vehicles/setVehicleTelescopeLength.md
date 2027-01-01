[PhysJS Reference](../../index.md) / [Vehicles](index.md) / setVehicleTelescopeLength

# setVehicleTelescopeLength

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-suspension.ts:654`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L654)

**Usage**

```ts
setVehicleTelescopeLength(world, vehicle, length)
```

`setVehicleTelescopeLength(world, vehicle, length)` updates the target axial rest separation (m) of a vehicle's telescoping steering column servo, held until changed again.

## Import

```ts
import { setVehicleTelescopeLength } from '@danielsimonjr/physjs';
```

## Details

- Requires a physical steering column configured with `suspension.steering.column.telescope` (`vehicle.rack?.column?.telescope`); otherwise throws `RangeError("vehicle has no telescoping column")`.
- Validates intact struts via `checkStruts(world, vehicle)`, requires positive finite `length` within the spline joint's configured `[min, max]` `limits` (`RangeError("telescope target outside travel limits")`).
- Updates the prismatic spline joint servo target via `setJointServo` while preserving its existing stiffness, damping, and `maxEffort` (no-op if `length` already equals `servo.target`).

### TypeScript signatures

```ts
function setVehicleTelescopeLength(world: World, vehicle: Vehicle, length: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createVehicle, createWorld, getVehicleSteeringState, setVehicleTelescopeLength, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Extend a telescoping steering column from `0.16 m` to `0.20 m` and verify the handwheel slides toward the new setpoint.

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
setVehicleTelescopeLength(world, vehicle, 0.20);
const before = getVehicleSteeringState(world, vehicle).column.telescope;
for (let i = 0; i < 15; i++) step(world, 0.01);
const after = getVehicleSteeringState(world, vehicle).column.telescope;
assert.equal(before.target, 0.20);
assert.ok(after.length > 0.18 && after.length <= 0.21);
console.log(before.target, after.length > 0.18);
```
**Out[1]=**
```text
0.2 true
```

### Scope

Retracting to the lower travel limit (`0.10 m`) shortens the separation.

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
setVehicleTelescopeLength(world, vehicle, 0.10);
for (let i = 0; i < 15; i++) step(world, 0.01);
const tel = getVehicleSteeringState(world, vehicle).column.telescope;
assert.equal(tel.target, 0.10);
assert.ok(tel.length < 0.13);
console.log(tel.target, tel.length < 0.13);
```
**Out[2]=**
```text
0.1 true
```

### Properties and Relations

Setting the length to its current target is an idempotent no-op.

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
setVehicleTelescopeLength(world, vehicle, 0.16);
const t = getVehicleSteeringState(world, vehicle).column.telescope;
assert.equal(t.target, 0.16);
assert.ok(Math.abs(t.length - 0.16) < 1e-9);
console.log(t.target, Number(t.length.toFixed(2)));
```
**Out[3]=**
```text
0.16 0.16
```

### Possible Issues

Target outside `[min, max]` travel limits or calling on a vehicle without a telescoping column throws `RangeError`.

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
const vTel = createVehicle(world, c1, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: { ...steerOpts, column: colOpts } }
});
const c2 = addBody(world, { type: 'dynamic', mass: 1100, inertia: [400, 1800, 1600], position: [5, 1, 0] });
const vPlain = createVehicle(world, c2, {
  ...baseVehicleOptions,
  wheelInertia: 1.2,
  tire: treadTire,
  suspension: { ...suspOpts, steering: steerOpts }
});
const errs = [];
for (const fn of [
  () => setVehicleTelescopeLength(world, vTel, 0.30),
  () => setVehicleTelescopeLength(world, vTel, 0.05),
  () => setVehicleTelescopeLength(world, vPlain, 0.15)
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

See [`getVehicleSteeringState`](getVehicleSteeringState.md) to read `column.telescope` telemetry and [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) to apply axial pull or steering torque.

[`getVehicleSteeringState`](getVehicleSteeringState.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`setVehicleSteering`](setVehicleSteering.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-suspension.ts#L654`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-suspension.ts#L654)

<!-- END GENERATED -->
