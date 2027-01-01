[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / trackBogieHydraulicAttachment

# trackBogieHydraulicAttachment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1334`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1334)

**Usage**

```ts
trackBogieHydraulicAttachment(world, bogie, referenceLength)
```

`trackBogieHydraulicAttachment(world, bogie, referenceLength)` builds a `HydraulicAttachment` connecting a sprung walking-beam `TrackBogie` pivot (`bodyB`) to a fixed chassis pin (`bodyA`) located `referenceLength` metres above the unloaded pivot along the suspension axis.

## Import

```ts
import { trackBogieHydraulicAttachment } from '@danielsimonjr/physjs';
```

## Details

- Requires a sprung walking-beam bogie (`LinY` limits and `localSecondaryA` present on `bogie.pivot`); a bogie without `suspension` (a rigid hinge or torsion-only pivot) throws `RangeError("hydraulic strut requires a sprung bogie")`.
- Requires `referenceLength` to be strictly greater than `-limits[0]` (the maximum upward compression travel) so the hydraulic cylinder cannot invert at full bump (`RangeError("hydraulic length too short for bogie compression")`).
- Returns `{ bodyA, bodyB, anchorA, anchorB, referenceLength }` ready to pass to `getHydraulicMotion` or `applyHydraulicActuator`, or to use as the `attachment` of a `stepHydraulicWorld` drive, with positive hydraulic stroke corresponding to downward suspension extension.

### TypeScript signatures

```ts
function trackBogieHydraulicAttachment(world: World, bogie: TrackBogie, referenceLength: number): HydraulicAttachment
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createArticulatedTrack, createWorld, getHydraulicMotion, trackBogieHydraulicAttachment } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a vertical hydraulic strut attachment on a sprung bogie and read its initial zero stroke with `getHydraulicMotion`.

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
const att = trackBogieHydraulicAttachment(world, track.bogies[0], 0.4);
const motion = getHydraulicMotion(world, att);
assert.equal(att.bodyA, chassis);
assert.equal(att.bodyB, track.bogies[0].body);
assert.equal(att.referenceLength, 0.4);
assert.ok(Math.abs(motion.stroke) < 1e-12);
console.log(att.referenceLength, Number(motion.stroke.toFixed(4)));
```
**Out[1]=**
```text
0.4 0
```

### Scope

The fixed anchor `anchorA` sits exactly `referenceLength` above the pivot along `+Y`.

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
const a1 = trackBogieHydraulicAttachment(world, track.bogies[0], 0.3);
const a2 = trackBogieHydraulicAttachment(world, track.bogies[0], 0.5);
assert.ok(Math.abs((a2.anchorA[1] - a1.anchorA[1]) - 0.2) < 1e-12);
console.log(Number((a2.anchorA[1] - a1.anchorA[1]).toFixed(4)));
```
**Out[2]=**
```text
0.2
```

### Properties and Relations

The returned `anchorB` is a fresh copy independent of the internal joint record.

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
const att = trackBogieHydraulicAttachment(world, track.bogies[0], 0.4);
att.anchorB[0] = 99;
const fresh = trackBogieHydraulicAttachment(world, track.bogies[0], 0.4);
assert.notEqual(fresh.anchorB[0], 99);
console.log(fresh.anchorB[0] !== 99);
```
**Out[3]=**
```text
true
```

### Possible Issues

Calling on an unsprung hinge bogie or passing `referenceLength <= -limits[0]` throws `RangeError`.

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
const sprung = createArticulatedTrack(world, chassis, {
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
const rigid = createArticulatedTrack(world, chassis, {
  ...articOpts,
  center: [1, -0.3, 0],
  roadWheels: 2,
  bogie: { mass: 15, inertia: [0.5, 0.5, 0.5], limits: [-0.35, 0.35] }
});
const errs = [];
for (const fn of [
  () => trackBogieHydraulicAttachment(world, sprung.bogies[0], 0.05),
  () => trackBogieHydraulicAttachment(world, rigid.bogies[0], 0.4)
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

See [`getHydraulicMotion`](../hydraulics/getHydraulicMotion.md) and [`applyHydraulicActuator`](../hydraulics/applyHydraulicActuator.md) to drive the attachment, and [`getTrackBogieState`](getTrackBogieState.md) for bogie telemetry.

[`getHydraulicMotion`](../hydraulics/getHydraulicMotion.md) · [`applyHydraulicActuator`](../hydraulics/applyHydraulicActuator.md) · [`getTrackBogieState`](getTrackBogieState.md) · [`setTrackBogiePreload`](setTrackBogiePreload.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1334`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/articulated-track.ts#L1334)

<!-- END GENERATED -->
