[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / stepSoil

# stepSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:861`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L861)

**Usage**

```ts
stepSoil(soil, footprints, dt)
```

`stepSoil(soil, footprints, dt)` advances the deformable `soil` grid by `dt` seconds under a batch of prescribed world-space rectangular `PrescribedFootprint`s, committing updated sinkages, permanent ruts, pressures, shear displacements, and optional bulldozing/mixing, and returning one `SoilContact` per footprint.

## Import

```ts
import { stepSoil } from '@danielsimonjr/physjs';
```

## Details

- Each `PrescribedFootprint` specifies world `center` (`[x, y, z]`), positive `width` and `length` (m), optional `yaw` in radians around `+Y` (positive from `+Z` toward `+X`, default `0`), optional `velocity` (m/s), optional `angularVelocity` (rad/s), and optional `shear` (`SoilContactShear`).
- Clips each horizontal rectangle against grid cells and any lower overlapping footprint in the batch so each cell area is supported once, evaluates Bekker normal pressure and Janosi-Hanamoto/Mohr-Coulomb shear traction (`tau = (c + p * tan(phi)) * (1 - exp(-j / K))`), and returns `{ force, torque, point, normal, normalForce, area, pressure, sinkage }` per footprint (torque about `footprint.center`).
- Passing `footprints = []` unloads all previously active cells so their `sinkage` rebounds elastically to `rut` and `pressure`/`shear` reset to `0`, while advancing `soil.time` by `dt`.
- Validates `footprints` array (`TypeError('Expected footprints')`), positive finite `dt`, and all footprint fields before mutating `soil`.

### TypeScript signatures

```ts
function stepSoil(soil: Soil, footprints: readonly PrescribedFootprint[], dt: number): SoilContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilSample, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Press a 0.6 m x 0.6 m footprint 0.05 m into flat soil while sliding in `+x` and verify upward support and resisting `-x` traction.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [c] = stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6, velocity: [1, 0, 0] }], 0.01);
assert.ok(Math.abs(c.area - 0.36) < 1e-12);
assert.ok(c.normalForce > 0);
assert.ok(c.force[0] < 0);
assert.equal(soil.time, 0.01);
console.log(c.area.toFixed(2), c.normalForce.toFixed(1), c.force[0].toFixed(1));
```
**Out[1]=**
```text
0.36 9030.0 -2011.9
```

### Scope

Pass an empty footprint list `[]` to unload previously active cells and advance `soil.time`.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6 }], 0.01);
const contacts = stepSoil(soil, [], 0.01);
const s = soilSample(soil, 0.1, 0.1);
assert.equal(contacts.length, 0);
assert.equal(s.pressure, 0);
assert.equal(s.sinkage, s.rut);
assert.equal(soil.time, 0.02);
console.log(contacts.length, s.pressure, soilHeight(soil, 0.1, 0.1).toFixed(4));
```
**Out[2]=**
```text
0 0 -0.0450
```

### Properties and Relations

Two identical overlapping footprints at different depths do not double-count soil support: the deeper footprint masks the shallower one.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const [deep, shallow] = stepSoil(soil, [
  { center: [0, -0.05, 0], width: 0.6, length: 0.6 },
  { center: [0, -0.02, 0], width: 0.6, length: 0.6 },
], 0.01);
assert.ok(Math.abs(deep.area - 0.36) < 1e-12);
assert.equal(shallow.area, 0);
assert.equal(shallow.normalForce, 0);
console.log(deep.area.toFixed(2), shallow.area, shallow.normalForce);
```
**Out[3]=**
```text
0.36 0 0
```

### Possible Issues

Non-array `footprints`, non-positive `dt`, or invalid footprint fields throw without advancing `soil.time`.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const errs = [];
for (const fn of [
  () => stepSoil(soil, null, 0.01),
  () => stepSoil(soil, [], 0),
  () => stepSoil(soil, [{ center: [0.5, -0.01, 0.5], width: -1, length: 1 }], 0.01),
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'RangeError']);
assert.equal(soil.time, 0);
console.log(JSON.stringify(errs), soil.time);
```
**Out[4]=**
```text
["TypeError","RangeError","RangeError"] 0
```

## See Also

See [`applySoil`](applySoil.md) and [`previewSoil`](previewSoil.md) for 3-D rigid-body footprints, [`stepSoilWheels`](stepSoilWheels.md) for rigid cylinder wheels, and [`createSoil`](createSoil.md) to build the terrain.

[`applySoil`](applySoil.md) · [`previewSoil`](previewSoil.md) · [`stepSoilWheels`](stepSoilWheels.md) · [`createSoil`](createSoil.md) · [`soilSample`](soilSample.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L861`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L861)

<!-- END GENERATED -->
