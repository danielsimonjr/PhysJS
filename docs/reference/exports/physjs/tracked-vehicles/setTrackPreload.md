[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackPreload

# setTrackPreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1477`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1477)

**Usage**

```ts
setTrackPreload(world, wheel, preload)
```

`setTrackPreload(world, wheel, preload)` updates the outward spring preload force (N) at zero travel for a spring-mounted `TrackWheel` (road wheel or idler with `roadSuspension` or `idlerTensioner`) without changing the wheel's current pose or velocity.

## Import

```ts
import { setTrackPreload } from '@danielsimonjr/physjs';
```

## Details

- Requires `wheel.axle` to be a live `wheel` joint attached to `wheel.body` with positive `stiffness` (`RangeError("expected a live spring-mounted track wheel")` otherwise).
- `preload` must be a finite non-negative number (`RangeError`; `TypeError` if not a number). Sets `restLength = preload / stiffness` and replaces the joint record under the same handle.
- Does not apply to rigid-hinge wheels, walking-beam bogies (`setTrackBogiePreload`), torsion arms (`setTrackArmPreload`), or guided idler carriers (`setTrackIdlerPreload`).

### TypeScript signatures

```ts
function setTrackPreload(world: World, wheel: TrackWheel, preload: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackSuspensionState, setTrackPreload } from '@danielsimonjr/physjs';
```

### Basic Examples

Adjust the vertical preload on a spring-mounted road wheel and verify via `getTrackSuspensionState`.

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
setTrackPreload(world, track.roadWheels[0], 1200);
const st = getTrackSuspensionState(world, track.roadWheels[0]);
assert.ok(Math.abs(st.preload - 1200) < 1e-9);
assert.ok(Math.abs(st.travel) < 1e-12);
console.log(Number(st.preload.toFixed(2)), Number(st.travel.toFixed(4)));
```
**Out[1]=**
```text
1200 0
```

### Scope

Also adjusts the horizontal tension preload on an idler configured with `idlerTensioner`.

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
  idlerTensioner: { stiffness: 20000, damping: 1000, preload: 800, limits: [-0.05, 0.05] }
});
setTrackPreload(world, track.idler, 1500);
const st = getTrackSuspensionState(world, track.idler);
assert.ok(Math.abs(st.preload - 1500) < 1e-9);
console.log(Number(st.preload.toFixed(2)));
```
**Out[2]=**
```text
1500
```

### Properties and Relations

Setting preload to `0` clears the static spring offset at zero travel.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  roadWheels: 1,
  roadSuspension: { stiffness: 10000, damping: 500, preload: 400, limits: [-0.08, 0.08] }
});
setTrackPreload(world, track.roadWheels[0], 0);
const st = getTrackSuspensionState(world, track.roadWheels[0]);
assert.equal(st.preload, 0);
console.log(st.preload);
```
**Out[3]=**
```text
0
```

### Possible Issues

Calling `setTrackPreload` on a rigid-hinge wheel (such as the sprocket or an unsprung idler) throws `RangeError`.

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
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
let errName = '';
try { setTrackPreload(world, track.sprocket, 500); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`getTrackSuspensionState`](getTrackSuspensionState.md) to read wheel suspension telemetry and [`setTrackBogiePreload`](setTrackBogiePreload.md) / [`setTrackArmPreload`](setTrackArmPreload.md) / [`setTrackIdlerPreload`](setTrackIdlerPreload.md) for other mounts.

[`getTrackSuspensionState`](getTrackSuspensionState.md) · [`setTrackBogiePreload`](setTrackBogiePreload.md) · [`setTrackArmPreload`](setTrackArmPreload.md) · [`setTrackIdlerPreload`](setTrackIdlerPreload.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1477`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1477)

<!-- END GENERATED -->
