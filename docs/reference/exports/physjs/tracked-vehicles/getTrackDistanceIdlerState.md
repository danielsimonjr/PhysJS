[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getTrackDistanceIdlerState

# getTrackDistanceIdlerState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/track-distance-idler.ts:288`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-distance-idler.ts#L288)

**Usage**

```ts
getTrackDistanceIdlerState(world, idler)
```

`getTrackDistanceIdlerState(world, idler)` reads the live carrier pitch `angle` (rad), pitch `speed` (rad/s), idler `spinSpeed` (rad/s), world `pivot` and `bearing` wrenches, and prescribed `tensioner` actuator telemetry for a `TrackDistanceIdler`.

## Import

```ts
import { getTrackDistanceIdlerState } from '@danielsimonjr/physjs';
```

## Details

- Validates live tensioner, carrier pivot, linked road arm pivot, and idler bearing joints via `linked(world, idler)`.
- The `tensioner` sub-object reports `{ length, speed, prescribed, distance, remaining, reaction, force, carrierTorque, armTorque }`, where `carrierTorque` and `armTorque` are moments about chassis `+X` at the carrier and road-arm pivots respectively.
- Throws `RangeError` if any joint is missing/modified or if the tensioner eyes coincide.

### TypeScript signatures

```ts
function getTrackDistanceIdlerState(w: World, idler: TrackDistanceIdler): TrackDistanceIdlerState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getTrackDistanceIdlerState } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial geometry and zero remaining ramp time on a locked distance idler.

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
const st = getTrackDistanceIdlerState(world, track.distanceIdler);
assert.ok(Math.abs(st.angle) < 1e-12);
assert.ok(Math.abs(st.tensioner.length - 0.82) < 1e-9);
assert.equal(st.tensioner.remaining, 0);
console.log(Number(st.angle.toFixed(4)), Number(st.tensioner.length.toFixed(2)), st.tensioner.remaining);
```
**Out[1]=**
```text
0 0.82 0
```

### Scope

Reports world-space `pivot` and `bearing` force/torque vectors alongside `tensioner.carrierTorque` and `tensioner.armTorque`.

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
const st = getTrackDistanceIdlerState(world, track.distanceIdler);
assert.equal(st.pivot.force.length, 3);
assert.equal(st.bearing.force.length, 3);
assert.ok(Number.isFinite(st.tensioner.carrierTorque) && Number.isFinite(st.tensioner.armTorque));
console.log(st.pivot.force.length, st.bearing.force.length, Number.isFinite(st.tensioner.armTorque));
```
**Out[2]=**
```text
3 3 true
```

### Properties and Relations

Initially `tensioner.prescribed` equals `tensioner.distance` and `tensioner.length`.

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
const t = getTrackDistanceIdlerState(world, track.distanceIdler).tensioner;
assert.ok(Math.abs(t.prescribed - t.length) < 1e-9);
assert.ok(Math.abs(t.distance - t.length) < 1e-9);
console.log(Math.abs(t.prescribed - t.length) < 1e-9);
```
**Out[3]=**
```text
true
```

### Possible Issues

Passing a world that does not contain the idler linkage throws `RangeError`.

**In[4]:=**
```ts
const w1 = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 4 } });
const chassis = addBody(w1, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(w1, chassis, {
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
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getTrackDistanceIdlerState(w2, track.distanceIdler); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setTrackIdlerDistance`](setTrackIdlerDistance.md) to command length ramps and [`getTrackArmState`](getTrackArmState.md) for the coupled road arm.

[`setTrackIdlerDistance`](setTrackIdlerDistance.md) · [`getTrackArmState`](getTrackArmState.md) · [`getTrackIdlerState`](getTrackIdlerState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-distance-idler.ts#L288`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/track-distance-idler.ts#L288)

<!-- END GENERATED -->
