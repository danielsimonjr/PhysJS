[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackArmState

# getTrackArmState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-arm.ts:241`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-arm.ts#L241)

**Usage**

```ts
getTrackArmState(world, arm)
```

`getTrackArmState(world, arm)` reads the relative rotation `angle` (rad), angular `speed` (rad/s), world pivot `force`/`torque`, torsion-bar `preload`/`springTorque`/`stopTorque`/`elasticEnergy`/`dampingPower`, and optional off-axis linear `shock` telemetry for a `TrackArm`.

## Import

```ts
import { getTrackArmState } from '@danielsimonjr/physjs';
```

## Details

- Validates live `arm.pivot` and `arm.wheel.axle` via `armJoint`, then reads hinge coordinate and motor reaction projected onto the pivot axis (`chassis +X`).
- When `roadArm.shock` is configured, also reads the distance-joint damper and returns `shock: { length, speed, lever, force, torque, dampingPower, reaction }`.
- Throws `RangeError` if the arm or shock joint is detached or collapsed.

### TypeScript signatures

```ts
function getTrackArmState(world: World, arm: TrackArm): TrackArmState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackArmState } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect a torsion-bar road arm with an attached linear shock absorber.

**In[1]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 8,
  width: 0.35,
  thickness: 0.04,
  shoeMass: 3,
  wheelMass: 12,
  friction: 0.8
};
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  roadWheels: 2,
  roadArm: {
    pivot: [0, 0.08, -0.18],
    center: [0, 0.04, -0.09],
    mass: 8,
    inertia: [0.1, 0.1, 0.1],
    stiffness: 1500,
    damping: 40,
    preload: 120,
    limits: [-0.35, 0.35],
    shock: { chassis: [0, 0.25, -0.05], arm: [0, 0.04, -0.05], damping: 600 }
  }
});
const st = getTrackArmState(world, track.arms[0]);
assert.ok(Math.abs(st.preload - 120) < 1e-9);
assert.ok(st.shock !== undefined && Math.abs(st.shock.length - 0.21) < 1e-9);
console.log(Number(st.preload.toFixed(1)), Number(st.shock.length.toFixed(3)));
```
**Out[1]=**
```text
120 0.21
```

### Scope

Without `roadArm.shock`, `state.shock` is omitted (`undefined`).

**In[2]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 8,
  width: 0.35,
  thickness: 0.04,
  shoeMass: 3,
  wheelMass: 12,
  friction: 0.8
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  roadWheels: 1,
  roadArm: {
    pivot: [0, 0.08, -0.18], center: [0, 0.04, -0.09],
    mass: 8, inertia: [0.1, 0.1, 0.1],
    stiffness: 1500, damping: 40, preload: 90, limits: [-0.35, 0.35]
  }
});
const st = getTrackArmState(world, track.arms[0]);
assert.equal(st.shock, undefined);
assert.ok(Math.abs(st.preload - 90) < 1e-9);
console.log(st.shock === undefined, Number(st.preload.toFixed(1)));
```
**Out[2]=**
```text
true 90
```

### Properties and Relations

The shock `lever` arm relates axial shock `force` to pivot `torque` (`shock.torque === shock.lever * shock.force`).

**In[3]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 8,
  width: 0.35,
  thickness: 0.04,
  shoeMass: 3,
  wheelMass: 12,
  friction: 0.8
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  roadWheels: 2,
  roadArm: {
    pivot: [0, 0.08, -0.18],
    center: [0, 0.04, -0.09],
    mass: 8,
    inertia: [0.1, 0.1, 0.1],
    stiffness: 1500,
    damping: 40,
    preload: 120,
    limits: [-0.35, 0.35],
    shock: { chassis: [0, 0.25, -0.05], arm: [0, 0.04, -0.05], damping: 600 }
  }
});
const st = getTrackArmState(world, track.arms[0]);
assert.equal(st.shock.torque, st.shock.lever * st.shock.force);
assert.ok(Math.abs(st.shock.lever) > 0);
console.log(Math.abs(st.shock.lever) > 0, st.shock.torque === st.shock.lever * st.shock.force);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Querying an arm in the wrong world throws `RangeError`.

**In[4]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 8,
  width: 0.35,
  thickness: 0.04,
  shoeMass: 3,
  wheelMass: 12,
  friction: 0.8
};
const w1 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(w1, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(w1, chassis, {
  ...articOpts,
  roadWheels: 2,
  roadArm: {
    pivot: [0, 0.08, -0.18],
    center: [0, 0.04, -0.09],
    mass: 8,
    inertia: [0.1, 0.1, 0.1],
    stiffness: 1500,
    damping: 40,
    preload: 120,
    limits: [-0.35, 0.35],
    shock: { chassis: [0, 0.25, -0.05], arm: [0, 0.04, -0.05], damping: 600 }
  }
});
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTrackArmState(w2, track.arms[0]); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setTrackArmPreload`](setTrackArmPreload.md) to adjust preload and [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) for a distance-idler linked to the last road arm.

[`setTrackArmPreload`](setTrackArmPreload.md) · [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-arm.ts#L241`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-arm.ts#L241)

<!-- END GENERATED -->
