[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackBogieState

# getTrackBogieState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1413`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/articulated-track.ts#L1413)

**Usage**

```ts
getTrackBogieState(world, bogie)
```

`getTrackBogieState(world, bogie)` reads the relative pitch `angle` (rad), pitch `speed` (rad/s), world pivot `force`/`torque`, and optional vertical `suspension` and pitch `torsion` spring telemetry for a walking-beam `TrackBogie`.

## Import

```ts
import { getTrackBogieState } from '@danielsimonjr/physjs';
```

## Details

- Works for both rigid-pivot walking beams (`hinge` joint, returning `{ angle, speed, force, torque }`) and sprung/torsion-sprung walking beams (`generic` joint, adding `suspension` heave telemetry along chassis `-Y` and/or `torsion` pitch spring telemetry about chassis `+X`).
- `suspension` reports `{ travel, speed, preload, springForce, stopForce, elasticEnergy, dampingPower }`; `torsion` reports `{ preload, springTorque, stopTorque, elasticEnergy, dampingPower }`.
- Throws `RangeError` if `bogie.pivot` is missing, detached, or modified to non-passive spring controls.

### TypeScript signatures

```ts
function getTrackBogieState(world: World, bogie: TrackBogie): TrackBogieState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackBogieState } from '@danielsimonjr/physjs';
```

### Basic Examples

Read heave `suspension` and pitch `torsion` telemetry from a sprung walking-beam bogie.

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
  bogie: {
    mass: 15,
    inertia: [0.5, 0.5, 0.5],
    limits: [-0.35, 0.35],
    suspension: { stiffness: 18000, damping: 900, preload: 600, limits: [-0.08, 0.08] },
    torsion: { stiffness: 400, damping: 20, preload: 25 }
  }
});
const st = getTrackBogieState(world, track.bogies[0]);
assert.ok(Math.abs(st.angle) < 1e-12);
assert.ok(Math.abs(st.suspension.preload - 600) < 1e-9);
assert.ok(Math.abs(st.torsion.preload - 25) < 1e-9);
console.log(Number(st.suspension.preload.toFixed(1)), Number(st.torsion.preload.toFixed(1)));
```
**Out[1]=**
```text
600 25
```

### Scope

On a plain hinge walking beam without `suspension` or `torsion`, those optional sub-objects are omitted.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  roadWheels: 2,
  bogie: { mass: 15, inertia: [0.5, 0.5, 0.5], limits: [-0.35, 0.35] }
});
const st = getTrackBogieState(world, track.bogies[0]);
assert.equal(st.suspension, undefined);
assert.equal(st.torsion, undefined);
assert.equal(st.force.length, 3);
console.log(st.suspension === undefined, st.torsion === undefined, st.force.length);
```
**Out[2]=**
```text
true true 3
```

### Properties and Relations

Initial elastic energy at zero deflection equals `0.5 * preload^2 / stiffness`.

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
  bogie: {
    mass: 15,
    inertia: [0.5, 0.5, 0.5],
    limits: [-0.35, 0.35],
    suspension: { stiffness: 18000, damping: 900, preload: 600, limits: [-0.08, 0.08] },
    torsion: { stiffness: 400, damping: 20, preload: 25 }
  }
});
const st = getTrackBogieState(world, track.bogies[0]);
const expectedE = 0.5 * (600 ** 2) / 18000;
assert.ok(Math.abs(st.suspension.elasticEnergy - expectedE) < 1e-9);
console.log(Number(st.suspension.elasticEnergy.toFixed(2)));
```
**Out[3]=**
```text
10
```

### Possible Issues

Querying a bogie against a world that does not contain its pivot throws `RangeError`.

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
  bogie: {
    mass: 15,
    inertia: [0.5, 0.5, 0.5],
    limits: [-0.35, 0.35],
    suspension: { stiffness: 18000, damping: 900, preload: 600, limits: [-0.08, 0.08] },
    torsion: { stiffness: 400, damping: 20, preload: 25 }
  }
});
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTrackBogieState(w2, track.bogies[0]); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setTrackBogiePreload`](setTrackBogiePreload.md) to adjust heave/torsion preloads and [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) to attach a hydraulic strut.

[`setTrackBogiePreload`](setTrackBogiePreload.md) · [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1413`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/articulated-track.ts#L1413)

<!-- END GENERATED -->
