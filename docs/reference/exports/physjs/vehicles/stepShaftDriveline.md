[PhysJS Reference](../../index.md) / [Vehicles](index.md) / stepShaftDriveline

# stepShaftDriveline

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:414`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-driveline.ts#L414)

**Usage**

```ts
stepShaftDriveline(stand, input, dt)
```

`stepShaftDriveline(stand, input, dt)` advances a standalone 4-wheel mechanical shaft driveline (longitudinal propeller shafts, right-angle conical gearsets, open or lockable differentials, optional flexible shafts/half-shafts, service brakes, and optional recoiling housing) for one timestep `dt` with no hidden internal history.

## Import

```ts
import { stepShaftDriveline } from '@danielsimonjr/physjs';
```

## Details

- `stand` specifies `driveline` (`ShaftDrivelineOptions`: `front` and/or `rear` `DrivenAxleOptions` matching `frontDrive`, optional `inputFlex`, `flexIntegration: "implicit" | "sampled"`, `centerLockingTorque`), `frontDrive` in `[0, 1]`, positive `outputInertia` and `wheelInertia`, and optional 3-component `housingInertia` `[Ix, Iy, Iz]` for a mobile dynamometer housing.
- `input` supplies 4-element `wheelSpeeds` (rad/s, order `[FL, FR, RL, RR]`), `inputTorque` (N m), 4-element `roadTorques` (N m), and optional `brakeLimits` (4 non-negative N m), `differentialLocks` (`{ front?, rear?, center? }` fractions in `[0, 1]`), `housingTorque` (`[tx, ty, tz]`), and `flexState` fed back from the previous step.
- Assembles a 1-D multibody shaft network with planetary constraints for differentials/conicals and clutches for locks/brakes, integrates across `dt`, and returns `{ shaftSpeed, wheelSpeeds, driveTorques, brakeTorques?, flex?, flexState?, sideGearTorques?, inboardBrakeTorques?, front?, rear?, center?, frontConical?, rearConical?, frontClutch?, rearClutch?, centerClutch?, housing? }`.
- Throws `TypeError` for unknown keys or wrong vector lengths, and `RangeError` for non-positive `dt`/`outputInertia`/`wheelInertia`, `frontDrive` outside `[0, 1]`, driveline axles inconsistent with `frontDrive`, or `housingTorque` without `housingInertia`.

### TypeScript signatures

```ts
function stepShaftDriveline(stand: ShaftDrivelineStand, input: ShaftDrivelineInput, dt: number): ShaftDrivelineResult
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepShaftDriveline } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a rear-wheel-drive open differential stand with equal road loads and verify symmetric rear acceleration.

**In[1]:=**
```ts
const stand = {
  driveline: {
    rear: { ratio: 0.25, carrierInertia: 0.2 }
  },
  frontDrive: 0,
  outputInertia: 0.1,
  wheelInertia: 1.0
};
const res = stepShaftDriveline(stand, {
  wheelSpeeds: [0, 0, 0, 0],
  inputTorque: 100,
  roadTorques: [0, 0, 0, 0]
}, 0.1);
assert.equal(res.wheelSpeeds[0], 0);
assert.equal(res.wheelSpeeds[1], 0);
assert.ok(res.wheelSpeeds[2] > 0 && Math.abs(res.wheelSpeeds[2] - res.wheelSpeeds[3]) < 1e-12);
assert.ok(Math.abs(res.shaftSpeed - 4 * res.wheelSpeeds[2]) < 1e-12);
assert.equal(Number(res.shaftSpeed.toFixed(4)), 42.1053);
assert.equal(Number(res.wheelSpeeds[2].toFixed(4)), 10.5263);
console.log(Number(res.shaftSpeed.toFixed(4)), Number(res.wheelSpeeds[2].toFixed(4)), Number(res.wheelSpeeds[3].toFixed(4)));
```
**Out[1]=**
```text
42.1053 10.5263 10.5263
```

### Scope

Lock a rear differential clutch under asymmetric road loads to suppress wheel-speed divergence.

**In[2]:=**
```ts
const stand = {
  driveline: {
    rear: { ratio: 0.25, carrierInertia: 0.2, lockingTorque: 500 }
  },
  frontDrive: 0,
  outputInertia: 0.1,
  wheelInertia: 1.0
};
const open = stepShaftDriveline(stand, {
  wheelSpeeds: [0, 0, 0, 0],
  inputTorque: 80,
  roadTorques: [0, 0, -200, 0]
}, 0.05);
const locked = stepShaftDriveline(stand, {
  wheelSpeeds: [0, 0, 0, 0],
  inputTorque: 80,
  roadTorques: [0, 0, -200, 0],
  differentialLocks: { rear: 1 }
}, 0.05);
const openDiff = Math.abs(open.wheelSpeeds[3] - open.wheelSpeeds[2]);
const lockedDiff = Math.abs(locked.wheelSpeeds[3] - locked.wheelSpeeds[2]);
assert.ok(openDiff > 1);
assert.ok(lockedDiff < 1e-9);
console.log(openDiff > 1, lockedDiff < 1e-9);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Applying `brakeLimits` produces wheel braking reactions in `brakeTorques` that decelerate spinning wheels.

**In[3]:=**
```ts
const stand = {
  driveline: {
    rear: { ratio: 0.25, carrierInertia: 0.2 }
  },
  frontDrive: 0,
  outputInertia: 0.1,
  wheelInertia: 1.0
};
const res = stepShaftDriveline(stand, {
  wheelSpeeds: [10, 10, 10, 10],
  inputTorque: 0,
  roadTorques: [0, 0, 0, 0],
  brakeLimits: [100, 100, 100, 100]
}, 0.05);
assert.ok(res.brakeTorques[0] < 0 && res.wheelSpeeds[0] < 10);
assert.ok(Math.abs(res.wheelSpeeds[0] - 5) < 1e-9);
assert.equal(Number(res.brakeTorques[0].toFixed(2)), -100);
console.log(Number(res.wheelSpeeds[0].toFixed(2)), Number(res.brakeTorques[0].toFixed(2)));
```
**Out[3]=**
```text
5 -100
```

### Possible Issues

Non-positive `dt`, mismatched `frontDrive` vs configured axles, or negative `brakeLimits` throw `RangeError`.

**In[4]:=**
```ts
const stand = {
  driveline: { rear: { ratio: 0.25, carrierInertia: 0.2 } },
  frontDrive: 0,
  outputInertia: 0.1,
  wheelInertia: 1.0
};
const baseIn = { wheelSpeeds: [0, 0, 0, 0], inputTorque: 0, roadTorques: [0, 0, 0, 0] };
const errs = [];
for (const fn of [
  () => stepShaftDriveline(stand, baseIn, 0),
  () => stepShaftDriveline({ ...stand, frontDrive: 0.5 }, baseIn, 0.05),
  () => stepShaftDriveline(stand, { ...baseIn, brakeLimits: [-1, 0, 0, 0] }, 0.05)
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

See [`createVehicle`](createVehicle.md) to couple a shaft driveline inside a full vehicle, and [`advancePowertrain`](advancePowertrain.md) for engine/transmission torque.

[`createVehicle`](createVehicle.md) · [`applyVehicle`](applyVehicle.md) · [`advancePowertrain`](advancePowertrain.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L414`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-driveline.ts#L414)

<!-- END GENERATED -->
