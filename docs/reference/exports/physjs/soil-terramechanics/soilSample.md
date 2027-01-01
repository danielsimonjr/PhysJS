[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilSample

# soilSample

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:320`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L320)

**Usage**

```ts
soilSample(soil, x, z)
```

`soilSample(soil, x, z)` reads the complete local state of the soil cell containing `(x, z)` — material index, deformed height, finite-difference surface normal, pressure, sinkage, permanent rut, accumulated shear displacement, and optional layer-mixing fields — or returns `undefined` outside the grid.

## Import

```ts
import { soilSample } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ materialIndex, height, normal, pressure, sinkage, rut, shear, mixDepth?, composition? }`. `height = rest[k] - sinkage[k]` (m), `pressure` is in Pa, `sinkage` and `rut` are in m, and `shear` is `[shearX, 0, shearZ]` in m.
- `normal` is the unit vector `unit([-dx, 1, -dz])` computed from central finite differences of deformed cell elevations (one-sided at grid boundaries, zero slope along a 1-cell axis).
- `materialIndex` is the palette index at the cell's current deformed sinkage (`materialAt(soil, k, sinkage[k])`). When `layerMixing` is enabled, `mixDepth` (m) and `composition` (palette volume fractions) are included.
- Non-finite `x` or `z` throws `RangeError`.

### TypeScript signatures

```ts
function soilSample(soil: Soil, x: number, z: number): SoilSample | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilSample, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Press and shear a soil cell with `stepSoil` and inspect the sampled height, pressure, sinkage, rut, and shear vector.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.04, 0], width: 0.6, length: 0.6, velocity: [1, 0, 0] }], 0.01);
const s = soilSample(soil, 0.1, 0.1);
assert.ok(Math.abs(s.height - (-0.04)) < 1e-12);
assert.ok(s.pressure > 0);
assert.ok(s.rut > 0 && s.rut < s.sinkage);
assert.ok(Math.abs(s.shear[0] - 0.01) < 1e-12);
assert.equal(s.shear[1], 0);
console.log(s.height.toFixed(3), s.pressure.toFixed(0), s.shear[0].toFixed(3));
```
**Out[1]=**
```text
-0.040 20067 0.010
```

### Scope

On a sloped grid, `normal` reflects the finite-difference gradient and `layerMixing` adds `mixDepth` and `composition`.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 1, cellSize: 1, heights: [0, 1],
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 8e5 }], layers: [{ depth: 0.05, materialIndex: 1 }], layerMixing: { initialDepth: 0.02 },
});
const s = soilSample(soil, 0.5, 0.5);
assert.ok(Math.abs(s.normal[0] - (-Math.SQRT1_2)) < 1e-12);
assert.ok(Math.abs(s.normal[1] - Math.SQRT1_2) < 1e-12);
assert.equal(s.mixDepth, 0.02);
assert.deepEqual(s.composition, [1, 0]);
console.log(s.normal[0].toFixed(4), s.normal[1].toFixed(4), s.mixDepth);
```
**Out[2]=**
```text
-0.7071 0.7071 0.02
```

### Properties and Relations

`soilSample(soil, x, z).height` matches `soilHeight(soil, x, z)` and returns `undefined` at the same out-of-bounds coordinates.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const s = soilSample(soil, 0.5, 0.5);
assert.equal(s.height, soilHeight(soil, 0.5, 0.5));
assert.equal(soilSample(soil, 5, 5), undefined);
console.log(s.height, soilSample(soil, 5, 5));
```
**Out[3]=**
```text
0 undefined
```

### Possible Issues

Non-finite query coordinates throw `RangeError`.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try { soilSample(soil, NaN, 0); } catch (e) { msg = e.name; }
assert.equal(msg, 'RangeError');
console.log(msg);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`soilHeight`](soilHeight.md), [`soilUnloadedHeight`](soilUnloadedHeight.md), and [`soilMaterialIndex`](soilMaterialIndex.md) for scalar cell queries, and [`stepSoil`](stepSoil.md) to deform the soil.

[`soilHeight`](soilHeight.md) · [`soilUnloadedHeight`](soilUnloadedHeight.md) · [`soilMaterialIndex`](soilMaterialIndex.md) · [`stepSoil`](stepSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L320`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L320)

<!-- END GENERATED -->
