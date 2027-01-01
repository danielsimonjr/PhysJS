[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / createSoil

# createSoil

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:192`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L192)

**Usage**

```ts
createSoil(input)
```

`createSoil(input)` validates soil grid geometry, Bekker/Mohr-Coulomb/Janosi-Hanamoto material properties, and optional multi-material palettes, strata layers, bulldozing, or inter-layer mixing, returning a mutable `Soil` terrain state initialized at `time = 0`.

## Import

```ts
import { createSoil } from '@danielsimonjr/physjs';
```

## Details

- `input` requires `origin` (`[minX, refY, minZ]` in m), positive safe integers `columns` and `rows`, positive `cellSize` (m), and base `SoilMaterial` parameters: non-negative `bekkerKc` and `bekkerKphi` (at least one nonzero, else `RangeError('Expected a nonzero Bekker modulus')`), positive `exponent`, positive `elasticStiffness` (Pa/m), optional non-negative `damping` (Pa.s/m, default `0`), non-negative `cohesion` (Pa), `frictionAngle` in `[0, pi/2)` rad (`RangeError('Friction angle must be below π/2')`), and positive `shearLength` (m).
- Optional grid features: `samplesPerAxis` integer in `[1, 8]` (default `1`), `heights` (length `columns * rows` offsets added to `origin[1]`), `materials` palette overrides paired with `materialIndices` and/or strictly increasing `layers` (`layerResponse` `'integrated'` default or `'local'`), `bulldozing`, and `layerMixing` (initializing `mixDepth` and `composition` typed arrays).
- Returns `{ options, materials, rest, sinkage, rut, pressure, shear, active, time, mixDepth?, composition? }` with frozen `options` and `materials` (`materials[0]` is the base soil) and zeroed `sinkage`, `rut`, `pressure`, and `shear` (`2 * count` X/Z pairs). Unknown keys throw `TypeError`.

### TypeScript signatures

```ts
function createSoil(input: SoilOptions): Soil
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilMaterialIndex, soilSample } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a 4x4 homogeneous Bekker soil grid and inspect its initialized buffers and surface height.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-2, 0, -2],
  columns: 4,
  rows: 4,
  cellSize: 1,
  bekkerKc: 1000,
  bekkerKphi: 5e5,
  exponent: 1.1,
  elasticStiffness: 1e7,
  cohesion: 1000,
  frictionAngle: 0.5,
  shearLength: 0.02,
});
assert.equal(soil.rest.length, 16);
assert.equal(soil.shear.length, 32);
assert.equal(soil.time, 0);
assert.equal(soilHeight(soil, 0, 0), 0);
console.log(soil.rest.length, soil.materials.length, soilHeight(soil, 0, 0));
```
**Out[1]=**
```text
16 1 0
```

### Scope

Configure a two-layer soil with a stiffer sub-layer at 0.05 m depth, initial surface height offsets, and `layerMixing`.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [0, 1, 0],
  columns: 2,
  rows: 2,
  cellSize: 0.5,
  heights: [0, 0.1, 0, 0.1],
  bekkerKc: 1000,
  bekkerKphi: 4e5,
  exponent: 1,
  elasticStiffness: 1e7,
  cohesion: 500,
  frictionAngle: 0.4,
  shearLength: 0.02,
  materials: [{ bekkerKphi: 1.2e6, elasticStiffness: 3e7 }],
  layers: [{ depth: 0.05, materialIndex: 1 }],
  layerMixing: { initialDepth: 0.02 },
});
assert.equal(soil.materials.length, 2);
assert.ok(Math.abs(soilHeight(soil, 0.75, 0.25) - 1.1) < 1e-12);
assert.equal(soilMaterialIndex(soil, 0.25, 0.25, 0.02), 0);
assert.equal(soilMaterialIndex(soil, 0.25, 0.25, 0.06), 1);
assert.equal(soil.mixDepth[0], 0.02);
console.log(soil.materials.length, soilHeight(soil, 0.75, 0.25).toFixed(1), soilMaterialIndex(soil, 0.25, 0.25, 0.06));
```
**Out[2]=**
```text
2 1.1 1
```

### Properties and Relations

`soil.options` and `soil.materials` are frozen, and an undeformed flat grid reports upward unit normal `[0, 1, 0]` via `soilSample`.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0],
  columns: 3,
  rows: 3,
  cellSize: 0.5,
  bekkerKc: 0,
  bekkerKphi: 5e5,
  exponent: 1,
  elasticStiffness: 1e7,
  cohesion: 0,
  frictionAngle: 0.5,
  shearLength: 0.02,
});
const s = soilSample(soil, 0.75, 0.75);
assert.equal(Object.isFrozen(soil.options), true);
assert.equal(Object.isFrozen(soil.materials), true);
assert.deepEqual(s.normal.map((x) => x + 0), [0, 1, 0]);
assert.equal(s.pressure, 0);
console.log(Object.isFrozen(soil.options), JSON.stringify(s.normal));
```
**Out[3]=**
```text
true [0,1,0]
```

### Possible Issues

Zero Bekker moduli, `frictionAngle >= pi/2`, invalid `samplesPerAxis`, or `layerResponse` without `layers` throws.

**In[4]:=**
```ts
const base = { origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1, bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02 };
const errs = [];
for (const opts of [
  { ...base, bekkerKc: 0, bekkerKphi: 0 },
  { ...base, frictionAngle: Math.PI / 2 },
  { ...base, samplesPerAxis: 9 },
  { ...base, layerResponse: 'local' },
]) {
  try { createSoil(opts); } catch (e) { errs.push(e.name + ': ' + e.message); }
}
assert.deepEqual(errs, [
  'RangeError: Expected a nonzero Bekker modulus',
  'RangeError: Friction angle must be below π/2',
  'RangeError: expected 1 to 8 soil samples per axis',
  'TypeError: layerResponse requires soil layers',
]);
console.log(errs.length, errs[0]);
```
**Out[4]=**
```text
4 RangeError: Expected a nonzero Bekker modulus
```

## See Also

See [`stepSoil`](stepSoil.md), [`applySoil`](applySoil.md), and [`stepSoilWheels`](stepSoilWheels.md) to deform the terrain, and [`soilSample`](soilSample.md), [`soilHeight`](soilHeight.md), and [`soilPressureAt`](soilPressureAt.md) to query it.

[`stepSoil`](stepSoil.md) · [`applySoil`](applySoil.md) · [`stepSoilWheels`](stepSoilWheels.md) · [`soilSample`](soilSample.md) · [`soilHeight`](soilHeight.md) · [`soilPressureAt`](soilPressureAt.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L192`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L192)

<!-- END GENERATED -->
