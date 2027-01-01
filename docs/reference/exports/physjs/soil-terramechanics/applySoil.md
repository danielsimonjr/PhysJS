[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / applySoil

# applySoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:926`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L926)

**Usage**

```ts
applySoil(world, soil, footprints, dt)
```

`applySoil(world, soil, footprints, dt)` advances the deformable `soil` grid by `dt` seconds under a batch of 3-D body-local `SoilLoad`s, commits terrain deformation, queues the resulting contact forces and torques onto `'dynamic'` bodies in `world`, and returns one `SoilContact` per load.

## Import

```ts
import { applySoil } from '@danielsimonjr/physjs';
```

## Details

- Requires `world.dims === 3` (`RangeError('Expected a 3D world')`) and an array of `SoilLoad`s (`TypeError('Expected footprints')`). Call once per rigid step immediately before `step(world, dt)`.
- Accepts rectangular body-local `SoilFootprint` pads (transformed from body coordinates via the body's scalar-first `[w, x, y, z]` unit quaternion pose, with local `yaw` in radians around `+Y`) and `SoilColliderFootprint` collider batches. The owner of a rectangular pad must be an enabled `'dynamic'` body (`RangeError('disabled soil pad owner')`, `RangeError('Expected a dynamic soil body')`).
- Queues `(c.force, c.torque)` via `PendingLoads` only for loads with `c.normalForce > 0` whose owner body is `'dynamic'`. Validation and contact computation run before committing either `soil` or `PendingLoads`, so a rejected call leaves both untouched.

### TypeScript signatures

```ts
function applySoil(world: World, soil: Soil, footprints: readonly SoilLoad[], dt: number): SoilContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applySoil, createSoil, createWorld, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a rectangular soil footprint under a 100 kg dynamic body, step the world, and verify upward impulse matches `force * dt / mass`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = applySoil(world, soil, [{ body, center: [0, 0, 0], width: 0.6, length: 0.6 }], 0.01);
step(world, 0.01);
const vy = getLinearVelocity(world, body)[1];
assert.ok(Math.abs(vy - (c.force[1] * 0.01) / 100) < 1e-12);
assert.equal(soil.time, 0.01);
console.log(c.normalForce.toFixed(1), vy.toFixed(4));
```
**Out[1]=**
```text
7224.0 0.7224
```

### Scope

Pass an empty batch `[]` to unload previously active soil cells while advancing `soil.time`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
applySoil(world, soil, [{ body, center: [0, 0, 0], width: 0.6, length: 0.6 }], 0.01);
const unloaded = applySoil(world, soil, [], 0.01);
assert.equal(unloaded.length, 0);
assert.equal(soil.active.size, 0);
assert.equal(soil.time, 0.02);
console.log(unloaded.length, soil.active.size, soil.time);
```
**Out[2]=**
```text
0 0 0.02
```

### Properties and Relations

Body-local tread `velocity` adds to the body's rigid velocity to generate forward traction force in `+x`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = applySoil(world, soil, [{ body, center: [0, 0, 0], width: 0.6, length: 0.6, velocity: [-1, 0, 0] }], 0.01);
step(world, 0.01);
const vx = getLinearVelocity(world, body)[0];
assert.ok(c.force[0] > 0);
assert.ok(Math.abs(vx - (c.force[0] * 0.01) / 100) < 1e-12);
console.log(c.force[0].toFixed(1), vx.toFixed(4));
```
**Out[3]=**
```text
1623.6 0.1624
```

### Possible Issues

A 2-D world throws before modifying `soil` or queuing loads.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try { applySoil(w2, soil, [], 0.01); } catch (e) { msg = e.name + ': ' + e.message; }
assert.equal(msg, 'RangeError: Expected a 3D world');
assert.equal(soil.time, 0);
console.log(msg, '|', soil.time);
```
**Out[4]=**
```text
RangeError: Expected a 3D world | 0
```

## See Also

See [`previewSoil`](previewSoil.md) to evaluate contacts without mutating state, [`validateSoilLoads`](validateSoilLoads.md) to pre-validate loads, [`stepSoil`](stepSoil.md) for prescribed footprints, and [`createSoil`](createSoil.md) to build the terrain.

[`previewSoil`](previewSoil.md) · [`validateSoilLoads`](validateSoilLoads.md) · [`stepSoil`](stepSoil.md) · [`createSoil`](createSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L926`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L926)

<!-- END GENERATED -->
