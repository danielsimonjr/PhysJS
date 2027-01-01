[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createTrackDrive

# createTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-drive.ts#L174)

**Usage**

```ts
createTrackDrive(world, chassis, options)
```

`createTrackDrive(world, chassis, options)` atomically builds a pair of left and right `ArticulatedTrack` belts separated by `gauge` together with a central planetary differential (`2 * carrier = left + right`), optional longitudinal conical reduction, differential lock clutch, and left/right brake clutches.

## Import

```ts
import { createTrackDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`), an enabled `chassis` body, non-empty string `id`, `gauge > track.width` (and clearing outboard double-pin connectors when present), positive `carrier` mass/inertia, and non-negative `lockTorque` and `brakeTorque`. `track.continuousDrive` is managed automatically and rejected if passed.
- Registers planetary constraint `id` (`[input, left.sprocket.axle, right.sprocket.axle]`), optional conical planetary `id + ".conical"` (`ratio` in `(0, 1)`), and clutches `id + ".lock"`, `id + ".leftBrake"`, and `id + ".rightBrake"` (with optional `lockThermal`/`brakeThermal`).
- Wraps construction in a world snapshot rollback so any validation or assembly failure leaves `world` unchanged.

### TypeScript signatures

```ts
function createTrackDrive(world: World, chassis: BodyHandle, options: TrackDriveOptions | RoutedTrackDriveOptions): TrackDrive
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, createTrackDrive, createWorld, getClutchState, getPlanetaryState } from '@danielsimonjr/physjs';
```

### Basic Examples

Build a dual-track planetary drive on a static test chassis and inspect its handles.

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
assert.equal(drive.differential, 'mainDrive');
assert.equal(drive.lock, 'mainDrive.lock');
assert.equal(drive.left.shoes.length, 14);
assert.equal(drive.right.shoes.length, 14);
assert.equal(drive.conical, undefined);
console.log(drive.differential, drive.left.shoes.length, drive.conical === undefined);
```
**Out[1]=**
```text
mainDrive 14 true
```

### Scope

Add a longitudinal `conical` bevel reduction (`ratio < 1`) ahead of the transverse differential carrier.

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
  conical: { ratio: 0.25, mass: 2, inertia: [0.05, 0.05, 0.05] }
});
assert.equal(drive.conical.id, 'mainDrive.conical');
console.log(drive.conical.id);
```
**Out[2]=**
```text
mainDrive.conical
```

### Properties and Relations

Registers the planetary differential and all three clutches (`lock`, `leftBrake`, `rightBrake`) directly on `world.joints`.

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
const differential = getPlanetaryState(world, drive.differential);
const packs = [drive.lock, drive.leftBrake, drive.rightBrake].map((id) => getClutchState(world, id));
assert.equal(differential.speeds.length, 3);
assert.deepEqual(packs.map((pack) => pack.modulation), [0, 0, 0]);
console.log(differential.speeds.length, packs.length);
```
**Out[3]=**
```text
3 3
```

### Possible Issues

Gauge narrower than track width, `conical.ratio >= 1`, or blank `id` throws without leaving partial bodies in `world`.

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
const errs = [];
for (const opts of [
  { ...driveOpts, gauge: 0.3 },
  { ...driveOpts, conical: { ratio: 1.0, mass: 2, inertia: [0.05, 0.05, 0.05] } },
  { ...driveOpts, id: '   ' }
]) {
  try { createTrackDrive(world, chassis, opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
assert.equal(bodyCount(world), 1);
console.log(JSON.stringify(errs), bodyCount(world));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"] 1
```

## See Also

See [`applyTrackDrive`](applyTrackDrive.md), [`getTrackDriveState`](getTrackDriveState.md), [`stepTrackDrive`](stepTrackDrive.md), and [`measureTrackDrive`](measureTrackDrive.md) to operate and measure the drive.

[`applyTrackDrive`](applyTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`stepTrackDrive`](stepTrackDrive.md) · [`measureTrackDrive`](measureTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-drive.ts#L174)

<!-- END GENERATED -->
