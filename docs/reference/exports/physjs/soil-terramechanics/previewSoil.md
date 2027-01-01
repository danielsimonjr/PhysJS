[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / previewSoil

# previewSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:907`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L907)

**Usage**

```ts
previewSoil(world, soil, footprints, dt)
```

`previewSoil(world, soil, footprints, dt)` evaluates the soil contact forces, torques, areas, and sinkages for a batch of 3-D body-local `SoilLoad`s (`SoilFootprint` or `SoilColliderFootprint`) over `dt` seconds without modifying `soil` or `world`.

## Import

```ts
import { previewSoil } from '@danielsimonjr/physjs';
```

## Details

- Requires a 3-D world (`world.dims === 3`, else `RangeError('Expected a 3D world')`) and an array of `SoilLoad` entries (`TypeError('Expected footprints')`).
- Supports both rectangular body-local `SoilFootprint` pads (transforming local `center` and `yaw` in radians around `+Y` via the body's scalar-first `[w, x, y, z]` pose quaternion) and `SoilColliderFootprint` collider batches (ray-sampled with `soil.options.samplesPerAxis`).
- Returns one `SoilContact` per load (`{ force, torque, point, normal, normalForce, area, pressure, sinkage }`), with `torque` computed about the body's solver origin. Because `commit = false`, `soil.rest`, `soil.sinkage`, `soil.rut`, `soil.pressure`, `soil.shear`, `soil.time`, and `world` pending loads remain completely unchanged.

### TypeScript signatures

```ts
function previewSoil(world: World, soil: Soil, footprints: readonly SoilLoad[], dt: number): SoilContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applySoil, checksum, createSoil, createWorld, previewSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Preview contact support on a 3-D dynamic body pressing into flat soil without advancing `soil.time` or mutating `world`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const before = checksum(world);
const [c] = previewSoil(world, soil, [{ body, center: [0, 0, 0], width: 0.6, length: 0.6 }], 0.01);
assert.ok(c.normalForce > 0);
assert.equal(soil.time, 0);
assert.equal(soil.rut.every((r) => r === 0), true);
assert.equal(checksum(world), before);
console.log(c.normalForce.toFixed(1), soil.time);
```
**Out[1]=**
```text
7224.0 0
```

### Scope

Add body-local tread `velocity` to preview traction force on a stationary body without deforming the grid.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = previewSoil(world, soil, [{ body, center: [0, 0, 0], width: 0.6, length: 0.6, velocity: [-1, 0, 0] }], 0.01);
assert.ok(c.force[0] > 0);
assert.equal(soil.active.size, 0);
console.log(c.force[0].toFixed(1), soil.active.size);
```
**Out[2]=**
```text
1623.6 0
```

### Properties and Relations

`previewSoil` returns the exact same `SoilContact` forces and torques that `applySoil` subsequently commits on the same state.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 100, inertia: [10, 10, 10], position: [0, -0.04, 0] });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const loads = [{ body, center: [0, 0, 0], width: 0.6, length: 0.6 }];
const [pre] = previewSoil(world, soil, loads, 0.01);
const [applied] = applySoil(world, soil, loads, 0.01);
assert.deepEqual(pre.force, applied.force);
assert.deepEqual(pre.torque, applied.torque);
assert.equal(soil.time, 0.01);
console.log(pre.normalForce === applied.normalForce, soil.time);
```
**Out[3]=**
```text
true 0.01
```

### Possible Issues

Calling `previewSoil` on a 2-D world or with a static rectangular pad owner throws `RangeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const wall = addBody(w3, { type: 'static' });
const soil = createSoil({
  origin: [-1, 0, -1], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const errs = [];
try { previewSoil(w2, soil, [], 0.01); } catch (e) { errs.push(e.name + ': ' + e.message); }
try { previewSoil(w3, soil, [{ body: wall, center: [0, 0, 0], width: 0.5, length: 0.5 }], 0.01); } catch (e) { errs.push(e.name + ': ' + e.message); }
assert.deepEqual(errs, ['RangeError: Expected a 3D world', 'RangeError: Expected a dynamic soil body']);
console.log(errs.length, errs[0]);
```
**Out[4]=**
```text
2 RangeError: Expected a 3D world
```

## See Also

See [`applySoil`](applySoil.md) to commit soil deformation and queue body loads, [`validateSoilLoads`](validateSoilLoads.md) to validate loads without sampling, and [`previewSoilWheels`](previewSoilWheels.md) to preview rigid wheel treads.

[`applySoil`](applySoil.md) · [`validateSoilLoads`](validateSoilLoads.md) · [`previewSoilWheels`](previewSoilWheels.md) · [`stepSoil`](stepSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L907`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L907)

<!-- END GENERATED -->
