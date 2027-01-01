[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / stepTrackDrive

# stepTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:174`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-ground.ts#L174)

**Usage**

```ts
stepTrackDrive(world, drive, input, dt, options)
```

`stepTrackDrive(world, drive, input, dt, options)` atomically applies `input` (and an optional chassis `drawbar` load), advances `world` by `dt` via `options.advance` (default `step`), collects `postSolve` ground contacts against `options.terrain`, commits the trial world only on success, and returns `TrackDriveMotion`.

## Import

```ts
import { stepTrackDrive } from '@danielsimonjr/physjs';
```

## Details

- Accepts `options = { terrain, drawbar?, advance? }` (`terrain`: distinct enabled body handles outside `drive`; optional `drawbar = { force, point, attachment? }` in chassis-local `point` and world `force`, requiring a dynamic chassis; optional synchronous `advance` function, default `step`).
- Runs on a `structuredClone` trial world first so any validation or solver error leaves the caller's `world` completely untouched.
- Returns the same `TrackDriveMotion` telemetry (`drive`, `left`, `right`, `speed`, `lateralSpeed`, `yawRate`) produced by `measureTrackDrive`.

### TypeScript signatures

```ts
function stepTrackDrive(w: World, d: TrackDrive, input: TrackDriveInput, dt: number, options: TrackDriveStep): TrackDriveMotion
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createTrackDrive, createWorld, stepTrackDrive } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a dual-track drive over a flat ground slab and read combined drive and ground telemetry.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [20, 0.5, 20] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 800, inertia: [400, 600, 400], position: [0, 0.7, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const motion = stepTrackDrive(world, drive, { torque: 250 }, 0.01, { terrain: [ground] });
assert.ok(motion.drive.left.speed > 0 && motion.drive.right.speed > 0);
assert.equal(motion.left.force.length, 3);
console.log(motion.drive.left.speed > 0, motion.left.force.length);
```
**Out[1]=**
```text
true 3
```

### Scope

Attach a rearward `drawbar` pull load on a dynamic chassis to test drawbar pull performance.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800, inertia: [400, 600, 400], position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const motion = stepTrackDrive(world, drive, { torque: 0 }, 0.01, {
  terrain: [ground],
  drawbar: { point: [0, 0, -1], force: [0, 0, -800] }
});
assert.ok(motion.speed < 0);
console.log(motion.speed < 0);
```
**Out[2]=**
```text
true
```

### Properties and Relations

A failed call (such as applying a drawbar to a static chassis) rolls back atomically and leaves `world.time` unchanged.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const t0 = world.time;
let errName = '';
try {
  stepTrackDrive(world, drive, { torque: 0 }, 0.01, {
    terrain: [ground],
    drawbar: { point: [0, 0, -1], force: [0, 0, -100] }
  });
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
assert.equal(world.time, t0);
console.log(errName, world.time === t0);
```
**Out[3]=**
```text
RangeError true
```

### Possible Issues

Non-function `advance`, unknown options keys, or `drawbar.attachment === chassis` throws immediately.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800, inertia: [400, 600, 400], position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const errs = [];
for (const opts of [
  { terrain: [ground], advance: 'step' },
  { terrain: [ground], unknown: 1 },
  { terrain: [ground], drawbar: { point: [0, 0, 0], force: [0, 0, -10], attachment: chassis } }
]) {
  try { stepTrackDrive(world, drive, { torque: 0 }, 0.01, opts); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError","RangeError"]
```

## See Also

See [`measureTrackDrive`](measureTrackDrive.md) for multi-vehicle stepping and [`applyTrackDrive`](applyTrackDrive.md) / [`createTrackDrive`](createTrackDrive.md) for manual drive control.

[`measureTrackDrive`](measureTrackDrive.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`createTrackDrive`](createTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L174`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-ground.ts#L174)

<!-- END GENERATED -->
