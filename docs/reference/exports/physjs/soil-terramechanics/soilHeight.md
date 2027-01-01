[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilHeight

# soilHeight

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:308`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L308)

**Usage**

```ts
soilHeight(soil, x, z)
```

`soilHeight(soil, x, z)` returns the current deformed surface elevation `rest[k] - sinkage[k]` (m) of the soil cell containing `(x, z)`, or `undefined` if `(x, z)` lies outside the grid.

## Import

```ts
import { soilHeight } from '@danielsimonjr/physjs';
```

## Details

- Maps `(x, z)` to cell indices `i = floor((x - origin[0]) / cellSize)` and `j = floor((z - origin[2]) / cellSize)`. Coordinates with `i < 0`, `j < 0`, `i >= columns`, or `j >= rows` return `undefined`.
- Non-finite `x` or `z` throws `RangeError` before indexing.
- While a cell is actively loaded, `soilHeight` reflects total `sinkage` (`rest - sinkage`); after elastic unloading (`stepSoil(soil, [], dt)`), `sinkage` rebounds to `rut` and `soilHeight` equals `soilUnloadedHeight`.

### TypeScript signatures

```ts
function soilHeight(soil: Soil, x: number, z: number): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilUnloadedHeight, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Query surface elevation inside and outside a 2x2 grid with per-cell initial height offsets.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [0, 1, 0], columns: 2, rows: 2, cellSize: 0.5, heights: [0, 0.2, 0.1, 0.3],
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const h0 = soilHeight(soil, 0.25, 0.25);
const h1 = soilHeight(soil, 0.75, 0.25);
const out = soilHeight(soil, 2, 0.25);
assert.equal(h0, 1);
assert.ok(Math.abs(h1 - 1.2) < 1e-12);
assert.equal(out, undefined);
console.log(h0, h1.toFixed(1), out);
```
**Out[1]=**
```text
1 1.2 undefined
```

### Scope

Under a pressing footprint, `soilHeight` drops to the loaded depth; unloading rebounds it to `soilUnloadedHeight`.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6 }], 0.01);
const loaded = soilHeight(soil, 0.1, 0.1);
const unloaded = soilUnloadedHeight(soil, 0.1, 0.1);
stepSoil(soil, [], 0.01);
const after = soilHeight(soil, 0.1, 0.1);
assert.ok(Math.abs(loaded - (-0.05)) < 1e-12);
assert.ok(unloaded > loaded && unloaded < 0);
assert.equal(after, unloaded);
console.log(loaded.toFixed(3), after.toFixed(4));
```
**Out[2]=**
```text
-0.050 -0.0450
```

### Properties and Relations

Cell boundaries are half-open `[min, max)`: `origin[0]` is inside cell 0 while `origin[0] + columns * cellSize` is outside.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const atMin = soilHeight(soil, 0, 0);
const atMax = soilHeight(soil, 2, 0);
assert.equal(atMin, 0);
assert.equal(atMax, undefined);
console.log(atMin, atMax);
```
**Out[3]=**
```text
0 undefined
```

### Possible Issues

Non-finite `x` or `z` throws `RangeError`.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try { soilHeight(soil, NaN, 0); } catch (e) { msg = e.name; }
assert.equal(msg, 'RangeError');
console.log(msg);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`soilUnloadedHeight`](soilUnloadedHeight.md) for the rebounded elevation after elastic unloading, [`soilSample`](soilSample.md) for full cell state, and [`createSoil`](createSoil.md) to initialize a grid.

[`soilUnloadedHeight`](soilUnloadedHeight.md) · [`soilSample`](soilSample.md) · [`createSoil`](createSoil.md) · [`stepSoil`](stepSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L308`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/soil.ts#L308)

<!-- END GENERATED -->
