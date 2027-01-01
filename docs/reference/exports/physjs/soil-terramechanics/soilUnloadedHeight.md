[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilUnloadedHeight

# soilUnloadedHeight

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:314`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L314)

**Usage**

```ts
soilUnloadedHeight(soil, x, z)
```

`soilUnloadedHeight(soil, x, z)` returns the rebounded surface elevation `rest[k] - rut[k]` (m) that cell `(x, z)` attains after elastic unloading, or `undefined` if `(x, z)` lies outside the grid.

## Import

```ts
import { soilUnloadedHeight } from '@danielsimonjr/physjs';
```

## Details

- Maps `(x, z)` with the same half-open cell lookup as `soilHeight`, throwing `RangeError` for non-finite coordinates and returning `undefined` outside the grid.
- Includes both permanent plastic `rut` depth and any transported spoil accumulated in `rest` (when `bulldozing` is enabled), while excluding temporary elastic sinkage `sinkage[k] - rut[k]`.
- Because `rut <= sinkage`, `soilUnloadedHeight(soil, x, z) >= soilHeight(soil, x, z)` always holds inside the grid, with equality once the cell is unloaded.

### TypeScript signatures

```ts
function soilUnloadedHeight(soil: Soil, x: number, z: number): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilHeight, soilUnloadedHeight, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Compare loaded `soilHeight` with rebounded `soilUnloadedHeight` while a footprint compresses the soil.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6 }], 0.01);
const loaded = soilHeight(soil, 0.1, 0.1);
const unloaded = soilUnloadedHeight(soil, 0.1, 0.1);
assert.ok(unloaded > loaded);
assert.ok(unloaded < 0);
console.log(loaded.toFixed(3), unloaded.toFixed(4));
```
**Out[1]=**
```text
-0.050 -0.0450
```

### Scope

Returns `undefined` outside grid bounds and equals `origin[1] + heights[k]` on undisturbed soil.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [0, 2, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
assert.equal(soilUnloadedHeight(soil, 0.5, 0.5), 2);
assert.equal(soilUnloadedHeight(soil, -0.1, 0.5), undefined);
console.log(soilUnloadedHeight(soil, 0.5, 0.5), soilUnloadedHeight(soil, -0.1, 0.5));
```
**Out[2]=**
```text
2 undefined
```

### Properties and Relations

Stepping with an empty footprint batch unloads every active cell so `soilHeight` rebounds to `soilUnloadedHeight` exactly.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.04, 0], width: 0.6, length: 0.6 }], 0.01);
const predicted = soilUnloadedHeight(soil, 0.1, 0.1);
stepSoil(soil, [], 0.01);
const actual = soilHeight(soil, 0.1, 0.1);
assert.equal(actual, predicted);
console.log(actual.toFixed(4), actual === predicted);
```
**Out[3]=**
```text
-0.0360 true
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
try { soilUnloadedHeight(soil, 0, Infinity); } catch (e) { msg = e.name; }
assert.equal(msg, 'RangeError');
console.log(msg);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`soilHeight`](soilHeight.md) for the loaded surface elevation, [`soilSample`](soilSample.md) for full cell state including `rut` and `sinkage`, and [`stepSoil`](stepSoil.md) to load and unload the grid.

[`soilHeight`](soilHeight.md) · [`soilSample`](soilSample.md) · [`stepSoil`](stepSoil.md) · [`createSoil`](createSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L314`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L314)

<!-- END GENERATED -->
