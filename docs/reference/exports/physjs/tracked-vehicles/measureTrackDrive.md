[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / measureTrackDrive

# measureTrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:96`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-ground.ts#L96)

**Usage**

```ts
measureTrackDrive(world, drive, terrain, contacts, dt)
```

`measureTrackDrive(world, drive, terrain, contacts, dt)` aggregates post-solve shoe-to-terrain contact impulses (`SolvedContact[]`) from an ordinary `step(world, dt, { postSolve })` into per-track ground forces, moments, normal load, thrust, lateral force, contact center, and weighted slip alongside `drive` and chassis motion (`speed`, `lateralSpeed`, `yawRate`).

## Import

```ts
import { measureTrackDrive } from '@danielsimonjr/physjs';
```

## Details

- Requires positive `dt` and an array of distinct enabled `terrain` body handles outside `drive` (`RangeError` if any handle is disabled, duplicated, or belongs to the drive).
- Filters `contacts` for pairs between `terrain` and the left or right belt bodies (shoes, double-pin connectors, and band segments), converting impulses to average forces (`impulse / dt`), moments about the chassis COM (`moment / dt`), normal-impulse-weighted `center`, and longitudinal/lateral/total `slip`.
- Designed for multi-vehicle worlds stepped once with a shared `postSolve` collector; for a single vehicle with optional drawbar load, use `stepTrackDrive`.

### TypeScript signatures

```ts
function measureTrackDrive(w: World, d: TrackDrive, terrain: readonly BodyHandle[], contacts: readonly SolvedContact[], dt: number): TrackDriveMotion
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyTrackDrive, createTrackDrive, createWorld, measureTrackDrive, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a tracked chassis on a static ground slab with a `postSolve` callback and measure ground forces via `measureTrackDrive`.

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
applyTrackDrive(world, drive, { torque: 200 });
const contacts = [];
step(world, 0.01, { postSolve: (r) => contacts.push(r) });
const m = measureTrackDrive(world, drive, [ground], contacts, 0.01);
assert.equal(m.left.force.length, 3);
assert.equal(m.right.force.length, 3);
assert.ok(Number.isFinite(m.speed) && Number.isFinite(m.yawRate));
console.log(m.left.force.length, Number.isFinite(m.speed), Number.isFinite(m.yawRate));
```
**Out[1]=**
```text
3 true true
```

### Scope

With an empty `contacts` list, both tracks report `points: 0`, `load: 0`, and `center: undefined`.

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
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const m = measureTrackDrive(world, drive, [ground], [], 0.01);
assert.equal(m.left.points, 0);
assert.equal(m.left.load, 0);
assert.equal(m.left.center, undefined);
assert.equal(m.right.points, 0);
assert.equal(m.right.load, 0);
assert.equal(m.right.center, undefined);
console.log(m.left.points, m.left.load, m.left.center);
```
**Out[2]=**
```text
0 0 undefined
```

### Properties and Relations

Projects chassis linear velocity along forward (`+Z`) and right (`+X`) and angular velocity along up (`+Y`).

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
const chassis = addBody(world, {
  type: 'dynamic', mass: 800, inertia: [400, 600, 400],
  position: [0, 1, 0], linearVelocity: [1, 0, 3], angularVelocity: [0, 0.5, 0]
});
const drive = createTrackDrive(world, chassis, driveOpts);
const m = measureTrackDrive(world, drive, [ground], [], 0.01);
assert.equal(m.speed, 3);
assert.equal(m.lateralSpeed, 1);
assert.equal(m.yawRate, 0.5);
console.log(m.speed, m.lateralSpeed, m.yawRate);
```
**Out[3]=**
```text
3 1 0.5
```

### Possible Issues

Including the chassis in `terrain`, duplicating a terrain handle, or passing `dt <= 0` throws `RangeError`.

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
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const drive = createTrackDrive(world, chassis, driveOpts);
const errs = [];
for (const fn of [
  () => measureTrackDrive(world, drive, [chassis], [], 0.01),
  () => measureTrackDrive(world, drive, [ground, ground], [], 0.01),
  () => measureTrackDrive(world, drive, [ground], [], 0)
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

See [`stepTrackDrive`](stepTrackDrive.md) for atomic stepping + measurement and [`getTrackDriveState`](getTrackDriveState.md) for shaft-only telemetry.

[`stepTrackDrive`](stepTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L96`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-ground.ts#L96)

<!-- END GENERATED -->
