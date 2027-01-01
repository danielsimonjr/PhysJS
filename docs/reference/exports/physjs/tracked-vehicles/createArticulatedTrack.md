[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / createArticulatedTrack

# createArticulatedTrack

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:661`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L661)

**Usage**

```ts
createArticulatedTrack(world, chassis, options)
```

`createArticulatedTrack(world, chassis, options)` constructs a physical articulated chain of rigid shoe bodies, pin hinges (single-pin, double-pin, or compliant band), toothed rear sprocket, front idler, and optional road wheels, walking-beam bogies, torsion arms, or tensioned idlers directly inside `world`.

## Import

```ts
import { createArticulatedTrack } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`) and a chassis body handle. Accepts either standard `ArticulatedTrackOptions` (symmetric stadium loop defined by `center`, `pitch`, `teeth` even and at least 8, `straightShoes` at least 1, `width`, `thickness`, `shoeMass`, `wheelMass`, `friction`) or `RoutedTrackOptions` (custom roller route).
- Optional assemblies: `roadWheels` (with `roadSuspension`, `bogie`, or `roadArm`), `idlerTensioner`, `idlerCarrier` (guided carrier with axial tensioner), `distanceIdler` (pivoted idler linked to the last road arm), `doublePin`, `band`, `pinBushing`, `pinBending`, `continuousDrive`, and `pinBreakForce`.
- Builds all bodies, colliders, and joints atomically inside a world snapshot rollback block; if any validation or assembly check fails, the world is restored unchanged. Drive the sprocket via `setJointMotor(world, track.sprocket.axle, speed, torque)` or use `createTrackDrive` to build a coupled left/right pair.

### TypeScript signatures

```ts
function createArticulatedTrack(world: World, chassis: BodyHandle, config: ArticulatedTrackOptions | RoutedTrackOptions): ArticulatedTrack
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, bodyCount, createArticulatedTrack, createWorld, getJoint, hasBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Assemble a closed single-pin articulated track on a static test stand chassis.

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
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
assert.equal(track.chassis, chassis);
assert.equal(track.pitch, 0.25);
assert.equal(track.shoes.length, 16);
assert.equal(track.pins.length, 16);
assert.equal(track.wheelbase, 1);
console.log(track.shoes.length, track.pins.length, Number(track.wheelbase.toFixed(2)));
```
**Out[1]=**
```text
16 16 1
```

### Scope

Add spring-mounted road wheels (`roadWheels` + `roadSuspension`) to the articulated track.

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
  roadSuspension: { stiffness: 15000, damping: 800, preload: 500, limits: [-0.08, 0.08] }
});
assert.equal(track.roadWheels.length, 2);
assert.equal(track.shoes.length, 24);
console.log(track.roadWheels.length, track.shoes.length);
```
**Out[2]=**
```text
2 24
```

### Properties and Relations

Check that the sprocket and idler are live bodies and that the sprocket has a hinge joint.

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
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 1, 0] });
const track = createArticulatedTrack(world, chassis, articOpts);
const sprocketExists = hasBody(world, track.sprocket.body);
const sprocketJoint = getJoint(world, track.sprocket.axle);
assert.equal(sprocketExists, true);
assert.equal(hasBody(world, track.idler.body), true);
assert.equal(sprocketJoint?.type, 'hinge');
console.log(sprocketExists, sprocketJoint.type);
```
**Out[3]=**
```text
true hinge
```

### Possible Issues

Creating an articulated track in a 2-D world or with an odd tooth count throws `RangeError` without leaving partial bodies behind.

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
const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
const c2 = addBody(w2, { type: 'static' });
const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const c3 = addBody(w3, { type: 'static', position: [0, 1, 0] });
const errs = [];
for (const fn of [
  () => createArticulatedTrack(w2, c2, articOpts),
  () => createArticulatedTrack(w3, c3, { ...articOpts, teeth: 9 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
assert.equal(bodyCount(w3), 1);
console.log(JSON.stringify(errs), bodyCount(w3));
```
**Out[4]=**
```text
["RangeError","RangeError"] 1
```

## See Also

See [`getArticulatedTrackState`](getArticulatedTrackState.md) to read belt speed and pin reactions, [`createTrackDrive`](createTrackDrive.md) to build a coupled left/right pair, and [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) for soil coupling.

[`getArticulatedTrackState`](getArticulatedTrackState.md) · [`createTrackDrive`](createTrackDrive.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`getTrackSuspensionState`](getTrackSuspensionState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L661`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L661)

<!-- END GENERATED -->
