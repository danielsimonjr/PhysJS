[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createTrackedVehicle

# createTrackedVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:167`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L167)

**Usage**

```ts
createTrackedVehicle(world, chassis, options)
```

`createTrackedVehicle(world, chassis, options)` constructs a detached continuous-belt tracked vehicle controller (`TrackedVehicle`) bound to a dynamic 3-D `chassis` (`+Y` up, `+Z` forward), initializing left and right sprocket states, loop length, shoe pitch, and an optional shared limited-slip driveline or massless mapped powertrain.

## Import

```ts
import { createTrackedVehicle } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`) and a dynamic `chassis` with positive mass (`RangeError` otherwise).
- Validates positive `track`, `wheelbase`, `radius`, `width` (`width <= track`), `restLength`, `stiffness`, `inertia`; non-negative `damping`, `friction`, `longitudinal`, `lateral`, `maxDriveTorque`, `maxBrakeTorque`; finite `anchorY`; and integer `shoeCount >= 4`.
- Computes `loopLength = 2 * (wheelbase + pi * radius)` and `pitch = loopLength / shoeCount`, and initializes `left` and `right` `angularVelocity` from chassis forward velocity at each track's lower run divided by `radius`.
- Optional `driveline` is `{ maxBias >= 1, powertrain? }`. A supplied `powertrain` (mapped or CVT options) must not set `automatic.clutchTorque`, else `RangeError("track differential requires a massless powertrain")`.

### TypeScript signatures

```ts
function createTrackedVehicle(world: World, chassis: BodyHandle, options: TrackedVehicleOptions): TrackedVehicle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createTrackedVehicle, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a tracked vehicle on a dynamic 3-D chassis and inspect `loopLength`, `pitch`, and initial track states.

**In[1]:=**
```ts
const trackedOpts = {
  track: 2.0,
  wheelbase: 3.0,
  anchorY: -0.2,
  radius: 0.3,
  width: 0.45,
  shoeCount: 24,
  restLength: 0.3,
  stiffness: 60000,
  damping: 5000,
  friction: 0.9,
  longitudinal: 12000,
  lateral: 16000,
  inertia: 6,
  maxDriveTorque: 4000,
  maxBrakeTorque: 6000
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 1, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const expectedLoop = 2 * (3.0 + Math.PI * 0.3);
assert.ok(Math.abs(veh.loopLength - expectedLoop) < 1e-12);
assert.ok(Math.abs(veh.pitch - expectedLoop / 24) < 1e-12);
assert.equal(veh.left.distance, 0);
assert.equal(veh.time, 0);
console.log(Number(veh.loopLength.toFixed(4)), Number(veh.pitch.toFixed(4)), veh.time);
```
**Out[1]=**
```text
7.885 0.3285 0
```

### Scope

Configure a shared limited-slip `driveline` with a massless automatic `powertrain`.

**In[2]:=**
```ts
const trackedOpts = {
  track: 2.0,
  wheelbase: 3.0,
  anchorY: -0.2,
  radius: 0.3,
  width: 0.45,
  shoeCount: 24,
  restLength: 0.3,
  stiffness: 60000,
  damping: 5000,
  friction: 0.9,
  longitudinal: 12000,
  lateral: 16000,
  inertia: 6,
  maxDriveTorque: 4000,
  maxBrakeTorque: 6000
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 1, 0] });
const veh = createTrackedVehicle(world, chassis, {
  ...trackedOpts,
  driveline: {
    maxBias: 2.5,
    powertrain: {
      torqueCurve: [[800, 300], [3000, 450]],
      gears: [4.0, 2.2],
      reverseRatio: 4.0,
      finalDrive: 3.5,
      efficiency: 0.9,
      automatic: { closedThrottle: [[800, -20], [3000, -60]], shiftBands: [[1000, 2400], [1200, 2800]] }
    }
  }
});
assert.equal(veh.powertrain.state.gear, 1);
assert.equal(veh.options.driveline.maxBias, 2.5);
console.log(veh.powertrain.state.gear, veh.options.driveline.maxBias);
```
**Out[2]=**
```text
1 2.5
```

### Properties and Relations

If the chassis starts moving forward at `3 m/s`, both sprockets initialize to `3 / radius = 10 rad/s`.

**In[3]:=**
```ts
const trackedOpts = {
  track: 2.0,
  wheelbase: 3.0,
  anchorY: -0.2,
  radius: 0.3,
  width: 0.45,
  shoeCount: 24,
  restLength: 0.3,
  stiffness: 60000,
  damping: 5000,
  friction: 0.9,
  longitudinal: 12000,
  lateral: 16000,
  inertia: 6,
  maxDriveTorque: 4000,
  maxBrakeTorque: 6000
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, {
  type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000],
  position: [0, 1, 0], linearVelocity: [0, 0, 3]
});
const veh = createTrackedVehicle(world, chassis, trackedOpts);
assert.ok(Math.abs(veh.left.angularVelocity - 10) < 1e-12);
assert.ok(Math.abs(veh.right.angularVelocity - 10) < 1e-12);
console.log(veh.left.angularVelocity, veh.right.angularVelocity);
```
**Out[3]=**
```text
10 10
```

### Possible Issues

Overlapping track widths (`width > track`), fewer than 4 shoes, or a static chassis throws `RangeError`.

**In[4]:=**
```ts
const trackedOpts = {
  track: 2.0,
  wheelbase: 3.0,
  anchorY: -0.2,
  radius: 0.3,
  width: 0.45,
  shoeCount: 24,
  restLength: 0.3,
  stiffness: 60000,
  damping: 5000,
  friction: 0.9,
  longitudinal: 12000,
  lateral: 16000,
  inertia: 6,
  maxDriveTorque: 4000,
  maxBrakeTorque: 6000
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const dyn = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 1, 0] });
const stat = addBody(world, { type: 'static' });
const errs = [];
for (const fn of [
  () => createTrackedVehicle(world, dyn, { ...trackedOpts, width: 2.5 }),
  () => createTrackedVehicle(world, dyn, { ...trackedOpts, shoeCount: 3 }),
  () => createTrackedVehicle(world, stat, trackedOpts)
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

See [`applyTrackedVehicle`](applyTrackedVehicle.md) to step the tracks, [`trackShoePoses`](trackShoePoses.md) to sample belt shoe geometry, and [`createArticulatedTrack`](createArticulatedTrack.md) for rigid-body articulated tracks.

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`trackShoePoses`](trackShoePoses.md) · [`trackDifferential`](trackDifferential.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L167`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L167)

<!-- END GENERATED -->
