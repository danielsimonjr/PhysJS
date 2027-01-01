[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackArmPreload

# setTrackArmPreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-arm.ts:228`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-arm.ts#L228)

**Usage**

```ts
setTrackArmPreload(world, arm, torque)
```

`setTrackArmPreload(world, arm, torque)` updates the torsion-bar preload torque (N m) at the assembled angle on an independent road-wheel `TrackArm` without moving the carrier or changing its angular velocity.

## Import

```ts
import { setTrackArmPreload } from '@danielsimonjr/physjs';
```

## Details

- Validates that `arm.pivot` is a live hinge with a servo and limits and that `arm.wheel.axle` is attached to `arm.body` (`RangeError("expected a live track arm and wheel")` otherwise).
- Calls `setJointServo` on `arm.pivot` with new angular setpoint `target = torque / stiffness` while preserving `stiffness`, `damping`, and `maxEffort`.
- `torque` must be finite and signed, with `|torque / stiffness| < pi` (`RangeError`; `TypeError` if not a number).

### TypeScript signatures

```ts
function setTrackArmPreload(world: World, arm: TrackArm, torque: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackArmState, setTrackArmPreload } from '@danielsimonjr/physjs';
```

### Basic Examples

Update the torsion-bar preload on a track road arm and read it back via `getTrackArmState`.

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
setTrackArmPreload(world, track.arms[0], 300);
const st = getTrackArmState(world, track.arms[0]);
assert.ok(Math.abs(st.preload - 300) < 1e-9);
assert.ok(Math.abs(st.angle) < 1e-12);
console.log(Number(st.preload.toFixed(1)), Number(st.angle.toFixed(4)));
```
**Out[1]=**
```text
300 0
```

### Scope

Supports signed (negative or zero) torsion-bar preloads.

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
setTrackArmPreload(world, track.arms[1], -75);
const st = getTrackArmState(world, track.arms[1]);
assert.ok(Math.abs(st.preload - (-75)) < 1e-9);
console.log(Number(st.preload.toFixed(1)));
```
**Out[2]=**
```text
-75
```

### Properties and Relations

Changing preload updates stored `elasticEnergy` at zero angle to `0.5 * torque^2 / stiffness`.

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
setTrackArmPreload(world, track.arms[0], 300);
const st = getTrackArmState(world, track.arms[0]);
assert.ok(Math.abs(st.elasticEnergy - (0.5 * 300 * 300 / 1500)) < 1e-9);
console.log(Number(st.elasticEnergy.toFixed(2)));
```
**Out[3]=**
```text
30
```

### Possible Issues

Non-finite `torque` or a detached arm handle throws `RangeError`.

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
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setTrackArmPreload(world, track.arms[0], NaN),
  () => setTrackArmPreload(other, track.arms[0], 100)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`getTrackArmState`](getTrackArmState.md) to read torsion-bar and shock telemetry and [`createArticulatedTrack`](createArticulatedTrack.md) to configure `roadArm`.

[`getTrackArmState`](getTrackArmState.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`setTrackPreload`](setTrackPreload.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-arm.ts#L228`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-arm.ts#L228)

<!-- END GENERATED -->
