[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackIdlerPreload

# setTrackIdlerPreload

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-idler.ts:205`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L205)

**Usage**

```ts
setTrackIdlerPreload(world, idler, preload)
```

`setTrackIdlerPreload(world, idler, preload)` updates the signed axial spring preload force (N) at the assembled tensioner length on a guided `TrackIdler` carrier without altering its current travel or velocity.

## Import

```ts
import { setTrackIdlerPreload } from '@danielsimonjr/physjs';
```

## Details

- Validates live `guide`, `tensioner` distance servo, and `wheel.axle` joints via `connections(world, idler)` (`RangeError("expected a live guided idler carrier")` otherwise).
- Computes the new tensioner free length `initialLength + preload / stiffness` (throwing `RangeError` if the resulting target is non-positive) and updates `idler.tensioner` via `setJointServo`.

### TypeScript signatures

```ts
function setTrackIdlerPreload(w: World, idler: TrackIdler, preload: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackIdlerState, setTrackIdlerPreload } from '@danielsimonjr/physjs';
```

### Basic Examples

Update the axial tensioner preload on a guided idler carrier and verify via `getTrackIdlerState`.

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
setTrackIdlerPreload(world, track.idlerCarrier, 1800);
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.ok(Math.abs(st.tensioner.preload - 1800) < 1e-9);
assert.ok(Math.abs(st.travel) < 1e-12);
console.log(Number(st.tensioner.preload.toFixed(1)), Number(st.travel.toFixed(4)));
```
**Out[1]=**
```text
1800 0
```

### Scope

Setting preload to `0` relaxes the spring force at the assembled length to zero.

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
    center: [0, 0, -0.05],
    guide: [0, 0, -0.05],
    limits: [-0.06, 0.06],
    mass: 10,
    inertia: [0.2, 0.2, 0.2],
    tensioner: { chassis: [0, 0, -0.35], carrier: [0, 0, -0.05], stiffness: 25000, damping: 1200, preload: 1000 }
  }
});
setTrackIdlerPreload(world, track.idlerCarrier, 0);
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.ok(Math.abs(st.tensioner.preload) < 1e-9);
assert.ok(Math.abs(st.tensioner.force) < 1e-9);
console.log(Number(st.tensioner.preload.toFixed(2)), Number(st.tensioner.force.toFixed(2)));
```
**Out[2]=**
```text
0 0
```

### Properties and Relations

At zero guide displacement and zero speed, `tensioner.force` equals the new `preload`.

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
setTrackIdlerPreload(world, track.idlerCarrier, 2200);
const st = getTrackIdlerState(world, track.idlerCarrier);
assert.ok(Math.abs(st.tensioner.force - 2200) < 1e-9);
console.log(Number(st.tensioner.force.toFixed(1)));
```
**Out[3]=**
```text
2200
```

### Possible Issues

A negative preload large enough to make the free spring length non-positive, or a wrong world, throws `RangeError`.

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
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setTrackIdlerPreload(world, track.idlerCarrier, -1e6),
  () => setTrackIdlerPreload(other, track.idlerCarrier, 500)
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

See [`getTrackIdlerState`](getTrackIdlerState.md) to read idler carrier telemetry and [`setTrackIdlerDistance`](setTrackIdlerDistance.md) for distance-actuated idlers.

[`getTrackIdlerState`](getTrackIdlerState.md) · [`setTrackIdlerDistance`](setTrackIdlerDistance.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-idler.ts#L205`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L205)

<!-- END GENERATED -->
