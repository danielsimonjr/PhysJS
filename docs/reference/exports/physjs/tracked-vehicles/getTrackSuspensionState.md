[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackSuspensionState

# getTrackSuspensionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1499`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1499)

**Usage**

```ts
getTrackSuspensionState(world, wheel)
```

`getTrackSuspensionState(world, wheel)` reads the live suspension travel (m), travel speed (m/s), wheel `spinSpeed` (rad/s), `preload` (N), `springForce` (N), `stopForce` (N), and total world bearing `force` (N) for a spring-mounted `TrackWheel`.

## Import

```ts
import { getTrackSuspensionState } from '@danielsimonjr/physjs';
```

## Details

- Requires a live spring-mounted `TrackWheel` (`wheel` joint with positive stiffness, created by `roadSuspension` or `idlerTensioner`); throws `RangeError` for rigid-hinge wheels.
- Returns `{ travel, speed, spinSpeed, preload, springForce, stopForce, force }`, where `preload = joint.restLength * joint.stiffness` and `springForce`/`stopForce` are projected onto the suspension solve axis.

### TypeScript signatures

```ts
function getTrackSuspensionState(world: World, wheel: TrackWheel): TrackSuspensionState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackSuspensionState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial and post-step suspension state on a spring-mounted road wheel.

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
  roadSuspension: { stiffness: 15000, damping: 800, preload: 500, limits: [-0.08, 0.08] }
});
const s0 = getTrackSuspensionState(world, track.roadWheels[0]);
step(world, 0.01);
const s1 = getTrackSuspensionState(world, track.roadWheels[0]);
assert.ok(Math.abs(s0.preload - 500) < 1e-9);
assert.equal(s1.force.length, 3);
assert.ok(Number.isFinite(s1.springForce) && Number.isFinite(s1.travel));
console.log(Number(s0.preload.toFixed(1)), s1.force.length, Number.isFinite(s1.springForce));
```
**Out[1]=**
```text
500 3 true
```

### Scope

Works identically for an idler mounted with `idlerTensioner`.

**In[2]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 4,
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
  idlerTensioner: { stiffness: 20000, damping: 1000, preload: 900, limits: [-0.05, 0.05] }
});
const st = getTrackSuspensionState(world, track.idler);
assert.ok(Math.abs(st.preload - 900) < 1e-9);
assert.equal(st.spinSpeed, 0);
console.log(Number(st.preload.toFixed(1)), st.spinSpeed);
```
**Out[2]=**
```text
900 0
```

### Properties and Relations

At assembly before stepping, `travel` and `speed` start at `0`.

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
  roadWheels: 1,
  roadSuspension: { stiffness: 12000, damping: 500, preload: 300, limits: [-0.06, 0.06] }
});
const st = getTrackSuspensionState(world, track.roadWheels[0]);
assert.ok(Math.abs(st.travel) < 1e-12 && Math.abs(st.speed) < 1e-12);
console.log(Number(st.travel.toFixed(4)), Number(st.speed.toFixed(4)));
```
**Out[3]=**
```text
0 0
```

### Possible Issues

Passing a rigid-mounted wheel (like `track.sprocket`) throws `RangeError`.

**In[4]:=**
```ts
const articOpts = {
  center: [0, -0.3, 0],
  pitch: 0.25,
  teeth: 8,
  straightShoes: 4,
  width: 0.35,
  thickness: 0.04,
  shoeMass: 3,
  wheelMass: 12,
  friction: 0.8
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
let errName = '';
try { getTrackSuspensionState(world, track.sprocket); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setTrackPreload`](setTrackPreload.md) to adjust preload and [`createArticulatedTrack`](createArticulatedTrack.md) to configure `roadSuspension` or `idlerTensioner`.

[`setTrackPreload`](setTrackPreload.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`getTrackBogieState`](getTrackBogieState.md) · [`getTrackArmState`](getTrackArmState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1499`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1499)

<!-- END GENERATED -->
