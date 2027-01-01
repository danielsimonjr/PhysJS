[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackIdlerState

# getTrackIdlerState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-idler.ts:212`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L212)

**Usage**

```ts
getTrackIdlerState(world, idler)
```

`getTrackIdlerState(world, idler)` reads the live guide `travel` (m), `speed` (m/s), idler `spinSpeed` (rad/s), guide reactions (`force`, `torque`, `stopForce`), wheel `bearing` reaction, and axial `tensioner` telemetry for a guided `TrackIdler` carrier.

## Import

```ts
import { getTrackIdlerState } from '@danielsimonjr/physjs';
```

## Details

- Validates live `guide`, `tensioner`, and `wheel.axle` joints via `connections(world, idler)`.
- The `tensioner` sub-object reports `{ length, speed, ratio, preload, force, alongGuide, elasticEnergy, dampingPower, reaction }`, where `ratio` is the cosine of the angle between the tensioner line of action and the guide axis, and `alongGuide = ratio * force`.
- Throws `RangeError` if any joint is detached or if the tensioner eyes coincide.

### TypeScript signatures

```ts
function getTrackIdlerState(w: World, idler: TrackIdler): TrackIdlerState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackIdlerState } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial guide and tensioner telemetry on a guided idler carrier.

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
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  idlerCarrier: {
    center: [0, 0, -0.05],
    guide: [0, 0, -0.05],
    limits: [-0.06, 0.06],
    mass: 10,
    inertia: [0.2, 0.2, 0.2],
    tensioner: { chassis: [0, 0, -0.35], carrier: [0, 0, -0.05], stiffness: 25000, damping: 1200, preload: 1000 }
  }
});
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.ok(Math.abs(st.travel) < 1e-12);
assert.ok(Math.abs(st.tensioner.length - 0.3) < 1e-12);
assert.ok(Math.abs(st.tensioner.preload - 1000) < 1e-9);
assert.ok(Math.abs(st.tensioner.ratio - 1) < 1e-12);
console.log(Number(st.tensioner.length.toFixed(2)), Number(st.tensioner.preload.toFixed(1)), Number(st.tensioner.ratio.toFixed(2)));
```
**Out[1]=**
```text
0.3 1000 1
```

### Scope

With an inclined guide (`pitch`), `tensioner.ratio` reflects the cosine projection between tensioner line and guide axis.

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
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  idlerCarrier: {
    center: [0, 0, -0.05], guide: [0, 0, -0.05], pitch: 0.2,
    limits: [-0.06, 0.06], mass: 10, inertia: [0.2, 0.2, 0.2],
    tensioner: { chassis: [0, 0, -0.35], carrier: [0, 0, -0.05], stiffness: 25000, damping: 1200, preload: 1000 }
  }
});
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.ok(Math.abs(st.tensioner.ratio - Math.cos(0.2)) < 1e-12);
assert.ok(Math.abs(st.tensioner.alongGuide - st.tensioner.ratio * st.tensioner.force) < 1e-9);
console.log(Number(st.tensioner.ratio.toFixed(4)));
```
**Out[2]=**
```text
0.9801
```

### Properties and Relations

Exposes `bearing` force/torque on the idler axle separately from the `guide` reactions.

**In[3]:=**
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
const track = createArticulatedTrack(world, chassis, {
  ...articOpts,
  idlerCarrier: {
    center: [0, 0, -0.05],
    guide: [0, 0, -0.05],
    limits: [-0.06, 0.06],
    mass: 10,
    inertia: [0.2, 0.2, 0.2],
    tensioner: { chassis: [0, 0, -0.35], carrier: [0, 0, -0.05], stiffness: 25000, damping: 1200, preload: 1000 }
  }
});
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.equal(st.force.length, 3);
assert.equal(st.bearing.force.length, 3);
console.log(st.force.length, st.bearing.force.length);
```
**Out[3]=**
```text
3 3
```

### Possible Issues

Querying an idler carrier in the wrong world throws `RangeError`.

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
const w1 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(w1, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(w1, chassis, {
  ...articOpts,
  idlerCarrier: {
    center: [0, 0, -0.05],
    guide: [0, 0, -0.05],
    limits: [-0.06, 0.06],
    mass: 10,
    inertia: [0.2, 0.2, 0.2],
    tensioner: { chassis: [0, 0, -0.35], carrier: [0, 0, -0.05], stiffness: 25000, damping: 1200, preload: 1000 }
  }
});
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTrackIdlerState(w2, track.idlerCarrier); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setTrackIdlerPreload`](setTrackIdlerPreload.md) to adjust tensioner preload and [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) for distance-actuated idlers.

[`setTrackIdlerPreload`](setTrackIdlerPreload.md) · [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-idler.ts#L212`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L212)

<!-- END GENERATED -->
