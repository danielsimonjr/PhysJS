[PhysJS Reference](../../index.md) / [Soil & Terramechanics](index.md) / soilPressure

# soilPressure

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soil.ts:394`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L394)

**Usage**

```ts
soilPressure(soil, depth, width, rut?, verticalVelocity?, materialIndex?)
```

`soilPressure(soil, depth, width, rut?, verticalVelocity?, materialIndex?)` evaluates the homogeneous Bekker loading/unloading contact pressure (Pa) for `soil.materials[materialIndex]` at sinkage `depth` (m) and tool `width` (m).

## Import

```ts
import { soilPressure } from '@danielsimonjr/physjs';
```

## Details

- Returns `0` when `depth <= rut` (default `rut = 0`). Otherwise computes elastic/plastic support `support = min(elasticStiffness * (depth - rut), (bekkerKc / width + bekkerKphi) * depth ** exponent)` and subtracts vertical dashpot damping `max(0, support - damping * verticalVelocity)` (positive `verticalVelocity` moves upward/unloads).
- Evaluates a single material palette entry (`materialIndex`, default `0`) without reading grid cells or strata layers; use `soilPressureAt` to evaluate the layered column response and stored rut at a specific `(x, z)` cell.
- Validates finite `depth`, positive `width`, non-negative `rut`, finite `verticalVelocity`, and integer `materialIndex` in `[0, soil.materials.length)` (`RangeError('Invalid soil material index')`).

### TypeScript signatures

```ts
function soilPressure(soil: Soil, depth: number, width: number, rut?: number, verticalVelocity?: number, materialIndex?: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createSoil, soilPressure, soilPressureAt } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute virgin Bekker pressure at 0.05 m sinkage for a 0.2 m wide tool and verify the closed-form Bekker law.

**In[1]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1.1, elasticStiffness: 1e7, cohesion: 500, frictionAngle: 0.5, shearLength: 0.02,
});
const p = soilPressure(soil, 0.05, 0.2);
const expected = (1000 / 0.2 + 5e5) * 0.05 ** 1.1;
assert.ok(Math.abs(p - expected) < 1e-6);
console.log(p.toFixed(2));
```
**Out[1]=**
```text
18713.64
```

### Scope

Evaluate unloading with a pre-existing `rut`, vertical dashpot `damping`, and a secondary palette `materialIndex`.

**In[2]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 0, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 2e6, damping: 1e4, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
  materials: [{ bekkerKphi: 1e6 }],
  layers: [{ depth: 0.1, materialIndex: 1 }],
});
const pReload = soilPressure(soil, 0.04, 0.2, 0.035, 0, 0);
const pUp = soilPressure(soil, 0.04, 0.2, 0, 0.5, 0);
const pMat1 = soilPressure(soil, 0.04, 0.2, 0, 0, 1);
assert.ok(Math.abs(pReload - 2e6 * 0.005) < 1e-6);
assert.ok(Math.abs(pUp - (5e5 * 0.04 - 1e4 * 0.5)) < 1e-6);
assert.ok(Math.abs(pMat1 - 1e6 * 0.04) < 1e-6);
console.log(pReload, pUp, pMat1);
```
**Out[2]=**
```text
9999.999999999995 15000 40000
```

### Properties and Relations

On an undisturbed homogeneous grid, `soilPressure(soil, depth, width)` equals `soilPressureAt(soil, x, z, depth, width)`.

**In[3]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const p1 = soilPressure(soil, 0.03, 0.25);
const p2 = soilPressureAt(soil, 0.5, 0.5, 0.03, 0.25);
assert.equal(p1, p2);
console.log(p1, p1 === p2);
```
**Out[3]=**
```text
15120 true
```

### Possible Issues

Non-positive `width`, negative `rut`, or an out-of-range `materialIndex` throws `RangeError`.

**In[4]:=**
```ts
const soil = createSoil({
  origin: [0, 0, 0], columns: 2, rows: 2, cellSize: 1,
  bekkerKc: 1000, bekkerKphi: 5e5, exponent: 1, elasticStiffness: 1e7, cohesion: 0, frictionAngle: 0.5, shearLength: 0.02,
});
const errs = [];
for (const fn of [
  () => soilPressure(soil, 0.05, 0),
  () => soilPressure(soil, 0.05, 0.2, -0.01),
  () => soilPressure(soil, 0.05, 0.2, 0, 0, 2),
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`soilPressureAt`](soilPressureAt.md) for cell-specific layered pressure using stored ruts, [`soilMaterialIndex`](soilMaterialIndex.md) to query palette indices, and [`createSoil`](createSoil.md) to configure Bekker parameters.

[`soilPressureAt`](soilPressureAt.md) · [`soilMaterialIndex`](soilMaterialIndex.md) · [`createSoil`](createSoil.md) · [`stepSoil`](stepSoil.md)

## Reference

- [Public API index](../../../API.md)
- [Soil & Terramechanics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soil.ts#L394`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/soil.ts#L394)

<!-- END GENERATED -->
