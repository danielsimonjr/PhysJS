[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / getArticulatedTrackState

# getArticulatedTrackState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1179`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1179)

**Usage**

```ts
getArticulatedTrackState(world, track)
```

`getArticulatedTrackState(world, track)` reads live sprocket `angularVelocity` (rad/s), `driveTorque` (N m), mean belt `speed` (m/s), per-pin connection/gap/reaction/bushing/bending telemetry (`pins`), `maxPinGap` (m), and `pinPairs` (only for double-pin tracks with `connectorCount: 2`) from an `ArticulatedTrack`.

## Import

```ts
import { getArticulatedTrackState } from '@danielsimonjr/physjs';
```

## Details

- Reads `getJointCoordinate(world, sprocket.axle).speed` and projects the sprocket motor reaction torque onto the chassis world `+X` axis.
- Computes mean tangential belt `speed` across all `track.shoes` relative to `chassis` along each shoe's outgoing `-Z` tangent.
- For each pin in `track.pins`, measures the world anchor gap `length(pointA - pointB)`, checks if the joint is still connected (broken pins report `connected: false` and zero reaction), and includes `bushing`, `bending`, and `tension` (for double-pin or band tracks) when configured.

### TypeScript signatures

```ts
function getArticulatedTrackState(world: World, track: ArticulatedTrack): ArticulatedTrackState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getArticulatedTrackState, setJointMotor, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect initial resting pin gaps and sprocket speed on a freshly assembled articulated track.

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
const track = createArticulatedTrack(world, chassis, articOpts);
const st = getArticulatedTrackState(world, track);
assert.equal(st.pins.length, 16);
assert.equal(st.pins.length, track.pins.length);
assert.equal(st.angularVelocity, 0);
assert.equal(st.pins.every((p) => p.connected), true);
assert.ok(st.maxPinGap < 1e-6);
console.log(st.pins.length, st.maxPinGap < 1e-6, st.angularVelocity);
```
**Out[1]=**
```text
16 true 0
```

### Scope

Drive the sprocket with `setJointMotor`, step the world, and observe nonzero `angularVelocity` and `driveTorque`.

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
const track = createArticulatedTrack(world, chassis, articOpts);
setJointMotor(world, track.sprocket.axle, 2, 500);
step(world, 0.01);
const st = getArticulatedTrackState(world, track);
assert.ok(st.angularVelocity > 0 && st.driveTorque > 0);
console.log(st.angularVelocity > 0, st.driveTorque > 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

With `pinBending` enabled, each pin reports bending `deflection`, `speed`, `torque`, `elasticEnergy`, and `dampingPower`.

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
  pinBending: { stiffness: 10, damping: 0.5 }
});
const st = getArticulatedTrackState(world, track);
assert.ok(st.pins.every((p) => p.bending !== undefined && p.bending.integration === 'implicit'));
assert.ok(Number.isFinite(st.pins[0].bending.elasticEnergy));
console.log(st.pins[0].bending.integration, Number.isFinite(st.pins[0].bending.elasticEnergy));
```
**Out[3]=**
```text
implicit true
```

### Possible Issues

Querying an articulated track against a different world where its bodies do not exist throws `RangeError`.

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
const track = createArticulatedTrack(w1, chassis, articOpts);
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getArticulatedTrackState(w2, track); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`createArticulatedTrack`](createArticulatedTrack.md) to build the track and [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) for soil forces.

[`createArticulatedTrack`](createArticulatedTrack.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`getTrackSuspensionState`](getTrackSuspensionState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1179`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1179)

<!-- END GENERATED -->
