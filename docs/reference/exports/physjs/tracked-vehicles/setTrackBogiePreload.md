[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackBogiePreload

# setTrackBogiePreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1356`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/articulated-track.ts#L1356)

**Usage**

```ts
setTrackBogiePreload(world, bogie, input)
```

`setTrackBogiePreload(world, bogie, input)` adjusts the vertical heave preload `force` (N, downward) and/or pitch torsion preload `torque` (N m, about chassis `+X`) on a sprung walking-beam `TrackBogie` without moving the pivot.

## Import

```ts
import { setTrackBogiePreload } from '@danielsimonjr/physjs';
```

## Details

- Accepts `input = { force?, torque? }` (rejecting unknown keys with `TypeError`, and requiring at least one of `force` or `torque`, else `RangeError("expected force or torque")`).
- Sets the passive `LinY` and/or `AngX` motor target on `bogie.pivot` to `load / stiffness`. `force` must be finite and non-negative; `torque` is finite and signed.
- Throws `RangeError` if the requested spring axis (`LinY` for `force`, `AngX` for `torque`) is not installed on that bogie.

### TypeScript signatures

```ts
function setTrackBogiePreload(world: World, bogie: TrackBogie, input: { readonly force?: number; readonly torque?: number; }): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackBogieState, setTrackBogiePreload } from '@danielsimonjr/physjs';
```

### Basic Examples

Update both heave `force` and pitch `torque` preloads on a sprung bogie and read them back.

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
setTrackBogiePreload(world, track.bogies[0], { force: 900, torque: -40 });
const st = getTrackBogieState(world, track.bogies[0]);
assert.ok(Math.abs(st.suspension.preload - 900) < 1e-9);
assert.ok(Math.abs(st.torsion.preload - (-40)) < 1e-9);
console.log(Number(st.suspension.preload.toFixed(1)), Number(st.torsion.preload.toFixed(1)));
```
**Out[1]=**
```text
900 -40
```

### Scope

Update only `force` while leaving the existing `torsion` preload untouched.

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
  bogie: {
    mass: 15,
    inertia: [0.5, 0.5, 0.5],
    limits: [-0.35, 0.35],
    suspension: { stiffness: 18000, damping: 900, preload: 600, limits: [-0.08, 0.08] },
    torsion: { stiffness: 400, damping: 20, preload: 25 }
  }
});
setTrackBogiePreload(world, track.bogies[0], { force: 1200 });
const st = getTrackBogieState(world, track.bogies[0]);
assert.ok(Math.abs(st.suspension.preload - 1200) < 1e-9);
assert.ok(Math.abs(st.torsion.preload - 25) < 1e-9);
console.log(Number(st.suspension.preload.toFixed(1)), Number(st.torsion.preload.toFixed(1)));
```
**Out[2]=**
```text
1200 25
```

### Properties and Relations

Updating preload preserves the bogie's current zero angle and zero heave travel.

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
setTrackBogiePreload(world, track.bogies[0], { torque: 80 });
const st = getTrackBogieState(world, track.bogies[0]);
assert.ok(Math.abs(st.torsion.preload - 80) < 1e-9);
assert.ok(Math.abs(st.angle) < 1e-12 && Math.abs(st.suspension.travel) < 1e-12);
console.log(Number(st.angle.toFixed(4)), Number(st.torsion.preload.toFixed(1)));
```
**Out[3]=**
```text
0 80
```

### Possible Issues

Passing an empty object, requesting `force` on an unsprung bogie, or passing unknown keys throws.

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
  bogie: { mass: 15, inertia: [0.5, 0.5, 0.5], limits: [-0.35, 0.35] }
});
const errs = [];
for (const fn of [
  () => setTrackBogiePreload(world, track.bogies[0], {}),
  () => setTrackBogiePreload(world, track.bogies[0], { force: 100 }),
  () => setTrackBogiePreload(world, track.bogies[0], { preload: 100 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`getTrackBogieState`](getTrackBogieState.md) to read back preloads and [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) for hydraulic struts.

[`getTrackBogieState`](getTrackBogieState.md) · [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) · [`setTrackPreload`](setTrackPreload.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1356`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/articulated-track.ts#L1356)

<!-- END GENERATED -->
