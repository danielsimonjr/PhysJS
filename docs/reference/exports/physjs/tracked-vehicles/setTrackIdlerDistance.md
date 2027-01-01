[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / setTrackIdlerDistance

# setTrackIdlerDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-distance-idler.ts:275`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-distance-idler.ts#L275)

**Usage**

```ts
setTrackIdlerDistance(world, idler, distance, duration)
```

`setTrackIdlerDistance(world, idler, distance, duration)` commands a constant-rate ramp on a `TrackDistanceIdler` actuator from its current eye separation to `distance` (m) over `duration` (s), then holds the final separation.

## Import

```ts
import { setTrackIdlerDistance } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `TrackDistanceIdler` (configured via `distanceIdler` alongside `roadArm`) validated by `linked(world, idler)`.
- Use a finite positive target within `idler.range` and a finite positive duration. The change in length divided by the duration must also be finite.
- Updates the existing tensioner joint. The ramp starts at the measured separation when you call the function.

### TypeScript signatures

```ts
function setTrackIdlerDistance(w: World, idler: TrackDistanceIdler, distance: number, duration: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackDistanceIdlerState, setTrackIdlerDistance, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a 0.83 m target over 0.2 s. Read the prescribed length and the time remaining after 0.05 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 4 } });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  center: [0, 0, 0],
  pitch: 0.2338883578120603,
  teeth: 10,
  straightShoes: 8,
  roadWheels: 1,
  roadArm: {
    pivot: [0.12, 0.134, 0.288],
    center: [0.12, 0.067, 0.144],
    mass: 75.26,
    inertia: [0.77, 0.77, 0.37],
    limits: [-0.55, 0.35],
    stiffness: 25000,
    damping: 500,
    preload: -10000
  },
  width: 0.32,
  thickness: 0.04,
  shoeMass: 6,
  wheelMass: 35.56,
  friction: 0.75,
  distanceIdler: {
    pivot: [0.12, 0.2, 0],
    center: [0.12, 0.1, 0],
    limits: [-0.65, 0.55],
    mass: 10,
    inertia: [0.14, 0.14, 0.14],
    wheelMass: 25.76,
    wheelInertia: [1.12, 0.618, 0.618],
    tensioner: {
      arm: [0.12, 0, -0.82],
      carrier: [0.12, 0, 0]
    }
  }
});
const idler = track.distanceIdler;
const target = 0.83;
setTrackIdlerDistance(world, idler, target, 0.2);
step(world, 0.05);
const st = getTrackDistanceIdlerState(world, idler);
assert.ok(Math.abs(st.tensioner.distance - target) < 1e-12);
assert.ok(Math.abs(st.tensioner.remaining - 0.15) < 1e-12);
assert.ok(Math.abs(st.tensioner.prescribed - 0.8225) < 1e-12);
console.log(Number(st.tensioner.prescribed.toFixed(4)), Number(st.tensioner.remaining.toFixed(2)));
```
**Out[1]=**
```text
0.8225 0.15
```

### Scope

Use a positive duration and set the target to the current separation to hold the same length.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 4 } });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  center: [0, 0, 0],
  pitch: 0.2338883578120603,
  teeth: 10,
  straightShoes: 8,
  roadWheels: 1,
  roadArm: {
    pivot: [0.12, 0.134, 0.288],
    center: [0.12, 0.067, 0.144],
    mass: 75.26,
    inertia: [0.77, 0.77, 0.37],
    limits: [-0.55, 0.35],
    stiffness: 25000,
    damping: 500,
    preload: -10000
  },
  width: 0.32,
  thickness: 0.04,
  shoeMass: 6,
  wheelMass: 35.56,
  friction: 0.75,
  distanceIdler: {
    pivot: [0.12, 0.2, 0],
    center: [0.12, 0.1, 0],
    limits: [-0.65, 0.55],
    mass: 10,
    inertia: [0.14, 0.14, 0.14],
    wheelMass: 25.76,
    wheelInertia: [1.12, 0.618, 0.618],
    tensioner: {
      arm: [0.12, 0, -0.82],
      carrier: [0.12, 0, 0]
    }
  }
});
const idler = track.distanceIdler;
const cur = getTrackDistanceIdlerState(world, idler).tensioner.length;
setTrackIdlerDistance(world, idler, cur, 0.05);
const st = getTrackDistanceIdlerState(world, idler);
assert.equal(st.tensioner.distance, cur);
assert.equal(st.tensioner.prescribed, cur);
assert.equal(st.tensioner.remaining, 0.05);
console.log(st.tensioner.distance === cur, st.tensioner.remaining);
```
**Out[2]=**
```text
true 0.05
```

### Properties and Relations

After stepping for the full `duration`, `tensioner.prescribed` reaches `distance` and `remaining` drops to `0`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 4 } });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  center: [0, 0, 0],
  pitch: 0.2338883578120603,
  teeth: 10,
  straightShoes: 8,
  roadWheels: 1,
  roadArm: {
    pivot: [0.12, 0.134, 0.288],
    center: [0.12, 0.067, 0.144],
    mass: 75.26,
    inertia: [0.77, 0.77, 0.37],
    limits: [-0.55, 0.35],
    stiffness: 25000,
    damping: 500,
    preload: -10000
  },
  width: 0.32,
  thickness: 0.04,
  shoeMass: 6,
  wheelMass: 35.56,
  friction: 0.75,
  distanceIdler: {
    pivot: [0.12, 0.2, 0],
    center: [0.12, 0.1, 0],
    limits: [-0.65, 0.55],
    mass: 10,
    inertia: [0.14, 0.14, 0.14],
    wheelMass: 25.76,
    wheelInertia: [1.12, 0.618, 0.618],
    tensioner: {
      arm: [0.12, 0, -0.82],
      carrier: [0.12, 0, 0]
    }
  }
});
const idler = track.distanceIdler;
const cur = getTrackDistanceIdlerState(world, idler).tensioner.length;
const target = cur + 0.005;
setTrackIdlerDistance(world, idler, target, 0.02);
step(world, 0.01);
step(world, 0.01);
const st = getTrackDistanceIdlerState(world, idler);
assert.ok(Math.abs(st.tensioner.prescribed - target) < 1e-12);
assert.ok(Math.abs(st.tensioner.remaining) < 1e-12);
console.log(Math.abs(st.tensioner.prescribed - target) < 1e-12, Number(st.tensioner.remaining.toFixed(4)));
```
**Out[3]=**
```text
true 0
```

### Possible Issues

The target must be within range. A zero or negative duration throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 4 } });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, {
  center: [0, 0, 0],
  pitch: 0.2338883578120603,
  teeth: 10,
  straightShoes: 8,
  roadWheels: 1,
  roadArm: {
    pivot: [0.12, 0.134, 0.288],
    center: [0.12, 0.067, 0.144],
    mass: 75.26,
    inertia: [0.77, 0.77, 0.37],
    limits: [-0.55, 0.35],
    stiffness: 25000,
    damping: 500,
    preload: -10000
  },
  width: 0.32,
  thickness: 0.04,
  shoeMass: 6,
  wheelMass: 35.56,
  friction: 0.75,
  distanceIdler: {
    pivot: [0.12, 0.2, 0],
    center: [0.12, 0.1, 0],
    limits: [-0.65, 0.55],
    mass: 10,
    inertia: [0.14, 0.14, 0.14],
    wheelMass: 25.76,
    wheelInertia: [1.12, 0.618, 0.618],
    tensioner: {
      arm: [0.12, 0, -0.82],
      carrier: [0.12, 0, 0]
    }
  }
});
const idler = track.distanceIdler;
const cur = getTrackDistanceIdlerState(world, idler).tensioner.length;
const errs = [];
for (const fn of [
  () => setTrackIdlerDistance(world, idler, idler.range[1] + 1, 0.1),
  () => setTrackIdlerDistance(world, idler, cur, -0.1),
  () => setTrackIdlerDistance(world, idler, cur, 0)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) to read actuator progress and forces, and [`setTrackIdlerPreload`](setTrackIdlerPreload.md) for spring-loaded idlers.

[`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`setTrackIdlerPreload`](setTrackIdlerPreload.md) · [`getTrackArmState`](getTrackArmState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-distance-idler.ts#L275`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-distance-idler.ts#L275)

<!-- END GENERATED -->
