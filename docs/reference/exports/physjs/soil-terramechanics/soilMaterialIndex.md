[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilMaterialIndex

# soilMaterialIndex

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:364`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L364)

**Usage**

```ts
soilMaterialIndex(soil, x, z, depth?)
```

`soilMaterialIndex(soil, x, z, depth?)` returns the `soil.materials` palette index at cell `(x, z)` at non-negative `depth` (m) below the reference surface — defaulting to the cell's current deformed `sinkage` — or `undefined` outside the grid.

## Import

```ts
import { soilMaterialIndex } from '@danielsimonjr/physjs';
```

## Details

- Returns `0` for the base soil or `1..materials.length - 1` for palette overrides. When `layers` are configured, binary search selects the deepest layer with `layer.depth <= depth` (so a query exactly at an interface `depth === layer.depth` selects the lower layer).
- When `depth` is omitted, uses `soil.sinkage[k]`. When provided, `depth` must be finite and `>= 0` (`RangeError` otherwise).
- Non-finite `x` or `z` throws `RangeError`; coordinates outside the grid return `undefined`.

### TypeScript signatures

```ts
function soilMaterialIndex(soil: Soil, x: number, z: number, depth?: number): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilMaterialIndex, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Query a two-layer soil above, exactly at, and below its 0.05 m interface.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 1.5e6 }],
  layers: [{ depth: 0.05, materialIndex: 1 }],
});
const above = soilMaterialIndex(soil, 0.5, 0.5, 0.04);
const at = soilMaterialIndex(soil, 0.5, 0.5, 0.05);
const below = soilMaterialIndex(soil, 0.5, 0.5, 0.08);
assert.equal(above, 0);
assert.equal(at, 1);
assert.equal(below, 1);
console.log(above, at, below);
```
**Out[1]=**
```text
0 1 1
```

### Scope

Omitting `depth` tracks the current deformed surface as `stepSoil` depresses a cell past a layer boundary.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 1.5e6 }],
  layers: [{ depth: 0.03, materialIndex: 1 }],
});
const before = soilMaterialIndex(soil, 0.1, 0.1);
stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6 }], 0.01);
const after = soilMaterialIndex(soil, 0.1, 0.1);
assert.equal(before, 0);
assert.equal(after, 1);
console.log(before, after);
```
**Out[2]=**
```text
0 1
```

### Properties and Relations

Horizontal `materialIndices` select per-cell surface materials when no deeper layer is reached, and out-of-bounds queries return `undefined`.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 1, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 9e5 }],
  materialIndices: [0, 1],
});
assert.equal(soilMaterialIndex(soil, 0.5, 0.5), 0);
assert.equal(soilMaterialIndex(soil, 1.5, 0.5), 1);
assert.equal(soilMaterialIndex(soil, 3, 0.5), undefined);
console.log(soilMaterialIndex(soil, 0.5, 0.5), soilMaterialIndex(soil, 1.5, 0.5), soilMaterialIndex(soil, 3, 0.5));
```
**Out[3]=**
```text
0 1 undefined
```

### Possible Issues

A negative `depth` throws `RangeError` even for out-of-bounds coordinates.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try { soilMaterialIndex(soil, 10, 10, -0.01); } catch (e) { msg = e.name; }
assert.equal(msg, 'RangeError');
console.log(msg);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`soilSample`](soilSample.md) for full cell state, [`soilPressureAt`](soilPressureAt.md) for column pressure across layers, and [`createSoil`](createSoil.md) for configuring palettes and layers.

[`soilSample`](soilSample.md) · [`soilPressureAt`](soilPressureAt.md) · [`soilPressure`](soilPressure.md) · [`createSoil`](createSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L364`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L364)

<!-- END GENERATED -->
