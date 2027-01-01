[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackDriveState

# getTrackDriveState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:413`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-drive.ts#L413)

**Usage**

```ts
getTrackDriveState(world, drive)
```

`getTrackDriveState(world, drive)` reads live planetary `differential` state, optional `conical` gearset speeds/torques/housing reaction, `lock`, `leftBrake`, and `rightBrake` clutch states, net `left`/`right` sprocket `{ speed, torque, power }`, and total clutch `slipPower` (W).

## Import

```ts
import { getTrackDriveState } from '@danielsimonjr/physjs';
```

## Details

- Validates all drive axles, planetary couplings, and clutches via `checkDrive(world, drive)` (`RangeError` if any axle or coupling was removed).
- Computes each side's net axle torque as `differential.torques[i+1] + lock.torques[i] + brake.torques[0]` and mechanical power `speed * torque`.
- Computes `slipPower` as the sum of `max(0, -torques[0] * slipSpeed)` across the lock, left brake, and right brake packs.

### TypeScript signatures

```ts
function getTrackDriveState(world: World, d: TrackDrive): TrackDriveState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyTrackDrive, createTrackDrive, createWorld, getTrackDriveState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read drive state after one step of torque application and verify differential speed relation `2 * carrier = left + right`.

**In[1]:=**
```ts
const driveOpts = {
  id: 'mainDrive',
  gauge: 1.6,
  track: {
    center: [0, -0.3, 0],
    pitch: 0.25,
    teeth: 8,
    straightShoes: 3,
    width: 0.35,
    thickness: 0.04,
    shoeMass: 3,
    wheelMass: 12,
    friction: 0.8
  },
  carrier: { mass: 8, inertia: [0.4, 0.4, 0.4] },
  lockTorque: 1500,
  brakeTorque: 2500
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
applyTrackDrive(world, drive, { torque: 150 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
const carrierSpeed = st.differential.speeds[0];
assert.ok(Math.abs(2 * carrierSpeed - (st.left.speed + st.right.speed)) < 1e-6);
assert.ok(st.slipPower >= 0);
console.log(Math.abs(2 * carrierSpeed - (st.left.speed + st.right.speed)) < 1e-6, st.slipPower >= 0);
```
**Out[1]=**
```text
true true
```

### Scope

When `conical` reduction is present, `state.conical` exposes `speed`, `pinionTorque`, `carrierTorque`, and `housingTorque`.

**In[2]:=**
```ts
const driveOpts = {
  id: 'mainDrive',
  gauge: 1.6,
  track: {
    center: [0, -0.3, 0],
    pitch: 0.25,
    teeth: 8,
    straightShoes: 3,
    width: 0.35,
    thickness: 0.04,
    shoeMass: 3,
    wheelMass: 12,
    friction: 0.8
  },
  carrier: { mass: 8, inertia: [0.4, 0.4, 0.4] },
  lockTorque: 1500,
  brakeTorque: 2500
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, {
  ...driveOpts,
  conical: { ratio: 0.5, mass: 2, inertia: [0.05, 0.05, 0.05] }
});
applyTrackDrive(world, drive, { torque: 100 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
assert.ok(st.conical !== undefined && st.conical.housingTorque.length === 3);
assert.ok(Math.abs(st.conical.speed - 2 * st.differential.speeds[0]) < 1e-5);
console.log(st.conical !== undefined, st.conical.housingTorque.length);
```
**Out[2]=**
```text
true 3
```

### Properties and Relations

Each side's `power` equals `speed * torque`.

**In[3]:=**
```ts
const driveOpts = {
  id: 'mainDrive',
  gauge: 1.6,
  track: {
    center: [0, -0.3, 0],
    pitch: 0.25,
    teeth: 8,
    straightShoes: 3,
    width: 0.35,
    thickness: 0.04,
    shoeMass: 3,
    wheelMass: 12,
    friction: 0.8
  },
  carrier: { mass: 8, inertia: [0.4, 0.4, 0.4] },
  lockTorque: 1500,
  brakeTorque: 2500
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
applyTrackDrive(world, drive, { torque: 120, rightBrake: 0.3 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
assert.ok(Math.abs(st.left.power - st.left.speed * st.left.torque) < 1e-12);
assert.ok(Math.abs(st.right.power - st.right.speed * st.right.torque) < 1e-12);
assert.ok(st.slipPower >= 0);
console.log(Math.abs(st.left.power - st.left.speed * st.left.torque) < 1e-12);
```
**Out[3]=**
```text
true
```

### Possible Issues

Querying a drive in a world that does not contain it throws `RangeError`.

**In[4]:=**
```ts
const driveOpts = {
  id: 'mainDrive',
  gauge: 1.6,
  track: {
    center: [0, -0.3, 0],
    pitch: 0.25,
    teeth: 8,
    straightShoes: 3,
    width: 0.35,
    thickness: 0.04,
    shoeMass: 3,
    wheelMass: 12,
    friction: 0.8
  },
  carrier: { mass: 8, inertia: [0.4, 0.4, 0.4] },
  lockTorque: 1500,
  brakeTorque: 2500
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTrackDriveState(other, drive); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`applyTrackDrive`](applyTrackDrive.md) to command the drive and [`measureTrackDrive`](measureTrackDrive.md) / [`stepTrackDrive`](stepTrackDrive.md) for ground contact motion.

[`applyTrackDrive`](applyTrackDrive.md) · [`measureTrackDrive`](measureTrackDrive.md) · [`stepTrackDrive`](stepTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L413`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-drive.ts#L413)

<!-- END GENERATED -->
