[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / trackShoePoses

# trackShoePoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:263`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L263)

**Usage**

```ts
trackShoePoses(vehicle, side)
```

`trackShoePoses(vehicle, side)` computes the chassis-local unloaded `{ index, position, tangent, normal }` of every shoe (`0 .. shoeCount - 1`) around the left or right stadium track loop at its current belt travel `distance`.

## Import

```ts
import { trackShoePoses } from '@danielsimonjr/physjs';
```

## Details

- Accepts `side` `"left"` (at `x = -track / 2`) or `"right"` (at `x = +track / 2`); any other value throws `RangeError("invalid track side")`.
- Places shoes at arc-length coordinates `((index + 0.5) * pitch + distance) mod loopLength` along four segments (`hub = anchorY - restLength`, `r = radius`): straight lower run (`y = hub - r`, `tangent = [0, 0, -1]`, `normal = [0, -1, 0]`), rear semicircular wrap, straight upper run (`y = hub + r`, `tangent = [0, 0, 1]`, `normal = [0, 1, 0]`), and front semicircular wrap.
- Returns `shoeCount` fresh `TrackShoePose` objects in chassis coordinates without mutating `vehicle`.

### TypeScript signatures

```ts
function trackShoePoses(vehicle: TrackedVehicle, side: TrackSide): TrackShoePose[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createTrackedVehicle, createWorld, trackShoePoses } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample left-side shoe poses and confirm the count, lateral coordinate, and unit tangent/normal vectors.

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
const poses = trackShoePoses(veh, 'left');
const p0 = poses[0];
assert.equal(poses.length, 24);
assert.equal(p0.position[0], -1);
assert.deepEqual(p0.tangent, [0, 0, -1]);
assert.deepEqual(p0.normal.map((value) => value + 0), [0, -1, 0]);
console.log(poses.length, p0.position[0], JSON.stringify(p0.normal));
```
**Out[1]=**
```text
24 -1 [0,-1,0]
```

### Scope

Advancing `vehicle.right.distance` shifts shoe positions along the right-side loop (`x = +track / 2`).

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
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const before = trackShoePoses(veh, 'right')[0].position[2];
veh.right.distance += 0.2;
const after = trackShoePoses(veh, 'right')[0].position[2];
assert.ok(Math.abs((before - after) - 0.2) < 1e-12);
console.log(Number((before - after).toFixed(4)));
```
**Out[2]=**
```text
0.2
```

### Properties and Relations

Every shoe's `tangent` and `normal` are orthogonal unit vectors.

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
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 1, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const poses = trackShoePoses(veh, 'left');
const ok = poses.every((p) => {
  const tn = p.tangent[0]*p.normal[0] + p.tangent[1]*p.normal[1] + p.tangent[2]*p.normal[2];
  const tl = Math.hypot(...p.tangent), nl = Math.hypot(...p.normal);
  return Math.abs(tn) < 1e-12 && Math.abs(tl - 1) < 1e-12 && Math.abs(nl - 1) < 1e-12;
});
assert.equal(ok, true);
console.log(ok);
```
**Out[3]=**
```text
true
```

### Possible Issues

Passing an invalid `side` string throws `RangeError`.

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
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 1, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
let errName = '';
try { trackShoePoses(veh, 'center'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`createTrackedVehicle`](createTrackedVehicle.md) and [`applyTrackedVehicle`](applyTrackedVehicle.md) for continuous-belt tracked vehicles.

[`createTrackedVehicle`](createTrackedVehicle.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L263`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L263)

<!-- END GENERATED -->
