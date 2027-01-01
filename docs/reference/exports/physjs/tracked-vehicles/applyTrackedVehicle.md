[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / applyTrackedVehicle

# applyTrackedVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:692`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L692)

**Usage**

```ts
applyTrackedVehicle(world, vehicle, input, dt, soil?)
```

`applyTrackedVehicle(world, vehicle, input, dt, soil?)` evaluates lower-run track contacts against rigid road colliders (and optional deformable `soil`), integrates both belt speeds and distances across `dt`, queues chassis and support loads before `step(world, dt)`, and returns `TrackedVehicleTelemetry`.

## Import

```ts
import { applyTrackedVehicle } from '@danielsimonjr/physjs';
```

## Details

- Requires an enabled dynamic 3-D `chassis`, positive `dt`, `throttle` and `steering` in `[-1, 1]` (or `throttle` in `[0, 1]` with a mapped powertrain), and optional `brake`, `leftBrake`, `rightBrake` in `[0, 1]`. `gyration` is allowed only when `driveline` is configured; `gear` only when `powertrain` is configured.
- Queues equal-and-opposite contact forces on the chassis and any dynamic rigid support body, and when `soil` is supplied, advances the soil footprints via `applySoil`.
- Commits `vehicle.left`, `vehicle.right`, `vehicle.time`, and optional `vehicle.powertrain` state only after all validation succeeds, returning `{ left, right, differential?, powertrain? }`.

### TypeScript signatures

```ts
function applyTrackedVehicle(world: World, v: TrackedVehicle, input: TrackedVehicleInput, dt: number, soil?: Soil): TrackedVehicleTelemetry
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyTrackedVehicle, createTrackedVehicle, createWorld, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive a tracked vehicle forward on a static road and verify grounded contacts and forward velocity.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 0.72, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const tel = applyTrackedVehicle(world, veh, { throttle: 0.7, steering: 0 }, 0.02);
step(world, 0.02);
const vz = getLinearVelocity(world, chassis)[2];
assert.ok(tel.left.contacts.length > 0 && tel.right.contacts.length > 0);
assert.ok(vz > 0 && veh.time === 0.02);
console.log(tel.left.contacts.length > 0, vz > 0, veh.time);
```
**Out[1]=**
```text
true true 0.02
```

### Scope

Combine a `steering` command with `rightBrake` from rest: the left drive torque exceeds the right, and the brake holds the right belt still.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 0.72, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const tel = applyTrackedVehicle(world, veh, { throttle: 0.6, steering: 0.5, rightBrake: 0.5 }, 0.02);
step(world, 0.02);
assert.ok(tel.left.driveTorque > tel.right.driveTorque);
assert.equal(tel.right.speed, 0);
console.log(tel.left.driveTorque > tel.right.driveTorque);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Belt travel advances by `angularVelocity * radius * dt` and accumulates into `vehicle.left.distance`.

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
const ground = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', mass: 6000, inertia: [5000, 8000, 4000], position: [0, 0.72, 0] });
const veh = createTrackedVehicle(world, chassis, trackedOpts);
const tel = applyTrackedVehicle(world, veh, { throttle: 0.8, steering: 0 }, 0.02);
assert.equal(veh.left.distance, tel.left.distance);
assert.ok(veh.left.distance > 0);
assert.ok(Math.abs(veh.left.distance - tel.left.angularVelocity * 0.3 * 0.02) < 1e-15);
console.log(veh.left.distance > 0, veh.left.distance === tel.left.distance);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Passing `gyration` without `driveline`, `throttle` outside `[-1, 1]`, or non-positive `dt` throws.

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
const errs = [];
for (const fn of [
  () => applyTrackedVehicle(world, veh, { throttle: 0, steering: 0, gyration: true }, 0.02),
  () => applyTrackedVehicle(world, veh, { throttle: 2, steering: 0 }, 0.02),
  () => applyTrackedVehicle(world, veh, { throttle: 0, steering: 0 }, 0)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError","RangeError"]
```

## See Also

See [`createTrackedVehicle`](createTrackedVehicle.md) to configure the tracked vehicle and [`trackDifferential`](trackDifferential.md) for the shared driveline split.

[`createTrackedVehicle`](createTrackedVehicle.md) · [`trackShoePoses`](trackShoePoses.md) · [`trackDifferential`](trackDifferential.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L692`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tracks.ts#L692)

<!-- END GENERATED -->
