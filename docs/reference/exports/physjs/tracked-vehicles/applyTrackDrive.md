[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / applyTrackDrive

# applyTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:359`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-drive.ts#L359)

**Usage**

```ts
applyTrackDrive(world, drive, input)
```

`applyTrackDrive(world, drive, input)` validates and queues one-step input drive `torque` (N m) on the carrier (or conical pinion) with equal-and-opposite reaction on a dynamic chassis, and updates the held differential `lock` and left/right service or parking brake clutch modulations.

## Import

```ts
import { applyTrackDrive } from '@danielsimonjr/physjs';
```

## Details

- Accepts `input = { torque, lock?, brake?, leftBrake?, rightBrake?, steering?, parkingBrake?, brakeModel? }` (`brakeModel`: `"shaft"` default or `"sampled"`). Rejects unknown keys with `TypeError`.
- Combines brake commands per side: `common = max(brake, parkingBrake ? 1 : 0)`, `left = min(1, common + leftBrake + max(0, -steering))`, `right = min(1, common + rightBrake + max(0, steering))`.
- Applies `torque` along chassis `+X` (or `+Z` when `drive.conical` is present) for one step only. Clutch modulations persist across steps until changed; every call sets all three packs, so an omitted command releases its pack. Validates the whole command, drive integrity (`checkDrive`), and enabled shafts before mutating clutches or committing loads.

### TypeScript signatures

```ts
function applyTrackDrive(world: World, d: TrackDrive, input: TrackDriveInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyTrackDrive, createTrackDrive, createWorld, getTrackDriveState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply drive torque to a track drive on a static stand, step once, and confirm both sprockets accelerate symmetrically.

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
applyTrackDrive(world, drive, { torque: 200 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
assert.ok(st.left.speed > 0 && st.right.speed > 0);
assert.ok(Math.abs(st.left.speed - st.right.speed) < 1e-6);
console.log(st.left.speed > 0, Math.abs(st.left.speed - st.right.speed) < 1e-6);
```
**Out[1]=**
```text
true true
```

### Scope

Positive `steering` engages the right brake clutch so the left sprocket turns faster than the right.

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
const drive = createTrackDrive(world, chassis, driveOpts);
applyTrackDrive(world, drive, { torque: 200, steering: 0.8 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
assert.ok(st.left.speed > st.right.speed);
console.log(st.left.speed > st.right.speed);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Read the held lock and right brake commands after a world step.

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
applyTrackDrive(world, drive, { torque: 200, lock: 1, rightBrake: 0.2 });
step(world, 0.01);
const st = getTrackDriveState(world, drive);
assert.equal(st.lock.modulation, 1);
assert.equal(st.leftBrake.modulation, 0);
assert.equal(st.rightBrake.modulation, 0.2);
console.log(st.lock.modulation, st.leftBrake.modulation, st.rightBrake.modulation);
```
**Out[3]=**
```text
1 0 0.2
```

### Possible Issues

Steering outside `[-1, 1]`, brake fraction outside `[0, 1]`, or invalid `brakeModel` throws.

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
const errs = [];
for (const inp of [
  { torque: 0, steering: 2 },
  { torque: 0, brake: 1.5 },
  { torque: 0, brakeModel: 'hydraulic' }
]) {
  try { applyTrackDrive(world, drive, inp); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`getTrackDriveState`](getTrackDriveState.md) to read shaft speeds and clutch power, and [`stepTrackDrive`](stepTrackDrive.md) for atomic stepping with ground telemetry.

[`getTrackDriveState`](getTrackDriveState.md) · [`stepTrackDrive`](stepTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L359`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-drive.ts#L359)

<!-- END GENERATED -->
