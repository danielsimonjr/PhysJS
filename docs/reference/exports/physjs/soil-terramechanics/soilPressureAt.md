[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilPressureAt

# soilPressureAt

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:376`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L376)

**Usage**

```ts
soilPressureAt(soil, x, z, depth, width, verticalVelocity?)
```

`soilPressureAt(soil, x, z, depth, width, verticalVelocity?)` evaluates the vertical contact pressure (Pa) under a trial tool of width `width` (m) at total sinkage `depth` (m) in cell `(x, z)`, accounting for the cell's stored `rut`, strata `layers`, `layerResponse` mode, and any active `layerMixing` zone; returns `undefined` outside the grid.

## Import

```ts
import { soilPressureAt } from '@danielsimonjr/physjs';
```

## Details

- Calls `columnResponse(soil, k, depth, width, soil.rut[k], verticalVelocity)` (`verticalVelocity` defaults to `0`). Returns `0` whenever `depth <= soil.rut[k]`.
- With `layers` and default `layerResponse: 'integrated'`, integrates the Bekker tangent increments across crossed strata (and blended `mixDepth` zone when `layerMixing` is enabled); with `layerResponse: 'local'`, evaluates the material at `depth` directly. When `layerMixing` gives a positive `mixDepth`, a `depth` inside the mixed zone uses the blended material in both modes.
- Validates finite `x`, `z`, `depth`, `verticalVelocity`, and positive `width` (`RangeError` on invalid inputs) before grid bounds check.

### TypeScript signatures

```ts
function soilPressureAt(soil: Soil, x: number, z: number, depth: number, width: number, verticalVelocity?: number): number | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilPressure, soilPressureAt, stepSoil } from '@danielsimonjr/physjs';
```

### Basic Examples

Query integrated layered pressure across a 0.04 m soft topsoil over a stiffer subsoil.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 0, bekkerKphi: 2e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 1e6 }],
  layers: [{ depth: 0.04, materialIndex: 1 }],
});
const p = soilPressureAt(soil, 0.5, 0.5, 0.06, 0.2);
const expected = 2e5 * 0.04 + 1e6 * (0.06 - 0.04);
assert.ok(Math.abs(p - expected) < 1e-6);
console.log(p);
```
**Out[1]=**
```text
27999.999999999996
```

### Scope

Compare `layerResponse: 'local'` against `'integrated'`, and observe `undefined` outside the grid.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 0, bekkerKphi: 2e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 1e6 }],
  layers: [{ depth: 0.04, materialIndex: 1 }],
  layerResponse: 'local',
});
const pLocal = soilPressureAt(soil, 0.5, 0.5, 0.06, 0.2);
const out = soilPressureAt(soil, 5, 5, 0.06, 0.2);
assert.ok(Math.abs(pLocal - 1e6 * 0.06) < 1e-6);
assert.equal(out, undefined);
console.log(pLocal, out);
```
**Out[2]=**
```text
60000 undefined
```

### Properties and Relations

After `stepSoil` forms a permanent rut, `soilPressureAt` returns `0` at depths `<= rut` unlike virgin `soilPressure(..., rut = 0)`.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [-1, 0, -1], columns: 4, rows: 4, cellSize: 0.5,
  bekkerKc: 0, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 5e6, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
stepSoil(soil, [{ center: [0, -0.05, 0], width: 0.6, length: 0.6 }], 0.01);
const pAt = soilPressureAt(soil, 0.1, 0.1, 0.04, 0.6);
const pVirgin = soilPressure(soil, 0.04, 0.6);
assert.equal(pAt, 0);
assert.ok(pVirgin > 0);
console.log(pAt, pVirgin);
```
**Out[3]=**
```text
0 20000
```

### Possible Issues

A non-positive `width` throws `RangeError` even outside the grid.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
let msg = '';
try { soilPressureAt(soil, 10, 10, 0.05, 0); } catch (e) { msg = e.name; }
assert.equal(msg, 'RangeError');
console.log(msg);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`soilPressure`](soilPressure.md) for homogeneous single-material pressure, [`soilMaterialIndex`](soilMaterialIndex.md) for strata queries, and [`createSoil`](createSoil.md) to configure `layers` and `layerResponse`.

[`soilPressure`](soilPressure.md) · [`soilMaterialIndex`](soilMaterialIndex.md) · [`createSoil`](createSoil.md) · [`stepSoil`](stepSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L376`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/soil.ts#L376)

<!-- END GENERATED -->
