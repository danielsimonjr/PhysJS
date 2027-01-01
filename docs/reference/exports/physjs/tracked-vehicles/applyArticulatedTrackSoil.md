[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / applyArticulatedTrackSoil

# applyArticulatedTrackSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1540`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1540)

**Usage**

```ts
applyArticulatedTrackSoil(world, soil, tracks, dt)
```

`applyArticulatedTrackSoil(world, soil, tracks, dt)` submits every shoe (and any band web segment) of one or more `ArticulatedTrack` instances to `applySoil` as one batch before `step(world, dt)`, returning per-track `{ shoes, web?, area, force, torque }` reactions.

## Import

```ts
import { applyArticulatedTrackSoil } from '@danielsimonjr/physjs';
```

## Details

- Requires an array `tracks` (`TypeError` otherwise) whose chassis bodies are enabled and whose shoe/web bodies are unique across the batch (`RangeError("duplicate soil shoe")` on duplicates).
- Gathers each shoe's colliders and forwards them to `applySoil(world, soil, loads, dt)`, which skips disabled and sensor colliders, then aggregates total active `area` (m^2), world `force` (N), and resultant world `torque` (N m) about each track's chassis origin.
- Submit all tracks sharing the same `Soil` grid together in a single call so multi-track soil deformation and footprints resolve consistently.

### TypeScript signatures

```ts
function applyArticulatedTrackSoil(world: World, soil: Soil, tracks: readonly ArticulatedTrack[], dt: number): ArticulatedTrackSoilReaction[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyArticulatedTrackSoil, createArticulatedTrack, createSoil, createWorld, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Place an articulated track resting on a deformable Bekker soil grid and evaluate one soil step.

**In[1]:=**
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
const chassis = addBody(world, { type: 'dynamic', mass: 400, inertia: [200, 300, 200], position: [0, 0.56, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
const soil = createSoil({
  origin: [-2, 0, -2], columns: 8, rows: 8, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7,
  cohesion: 1000, frictionAngle: 0.5, shearLength: 0.02
});
const [res] = applyArticulatedTrackSoil(world, soil, [track], 0.01);
step(world, 0.01);
assert.equal(res.shoes.length, 16);
assert.equal(res.shoes.length, track.shoes.length);
assert.equal(res.force.length, 3);
assert.equal(res.torque.length, 3);
assert.ok(res.area >= 0 && soil.time === 0.01);
console.log(res.shoes.length, res.area >= 0, soil.time);
```
**Out[1]=**
```text
16 true 0.01
```

### Scope

When the track is elevated above the soil surface, active `area` and `force` are zero while `soil.time` advances.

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
const chassis = addBody(world, { type: 'static', position: [0, 3, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
const soil = createSoil({
  origin: [-2, 0, -2], columns: 4, rows: 4, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7,
  cohesion: 1000, frictionAngle: 0.5, shearLength: 0.02
});
const [res] = applyArticulatedTrackSoil(world, soil, [track], 0.01);
assert.equal(res.area, 0);
assert.deepEqual(res.force, [0, 0, 0]);
assert.equal(soil.time, 0.01);
console.log(res.area, JSON.stringify(res.force));
```
**Out[2]=**
```text
0 [0,0,0]
```

### Properties and Relations

Submitting an empty track array returns `[]` and still advances `soil.time` by `dt`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7,
  cohesion: 1000, frictionAngle: 0.5, shearLength: 0.02
});
const out = applyArticulatedTrackSoil(world, soil, [], 0.02);
assert.deepEqual(out, []);
assert.equal(soil.time, 0.02);
console.log(out.length, soil.time);
```
**Out[3]=**
```text
0 0.02
```

### Possible Issues

Passing a non-array `tracks` argument throws `TypeError`, and passing the same track twice throws `RangeError`.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 2, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
const soil = createSoil({
  origin: [-2, 0, -2], columns: 4, rows: 4, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7,
  cohesion: 1000, frictionAngle: 0.5, shearLength: 0.02
});
const errs = [];
for (const fn of [
  () => applyArticulatedTrackSoil(world, soil, track, 0.01),
  () => applyArticulatedTrackSoil(world, soil, [track, track], 0.01)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`createArticulatedTrack`](createArticulatedTrack.md) to build the tracks and [`applySoil`](../soil-terramechanics/applySoil.md) for the underlying soil step.

[`createArticulatedTrack`](createArticulatedTrack.md) · [`applySoil`](../soil-terramechanics/applySoil.md) · [`createSoil`](../soil-terramechanics/createSoil.md) · [`getArticulatedTrackState`](getArticulatedTrackState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1540`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1540)

<!-- END GENERATED -->
