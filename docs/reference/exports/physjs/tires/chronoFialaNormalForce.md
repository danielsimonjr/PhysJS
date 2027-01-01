[PhysJS Reference](../../index.md) / [Tires](index.md) / chronoFialaNormalForce

# chronoFialaNormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/chrono-fiala.ts:106`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-fiala.ts#L106)

**Usage**

```ts
chronoFialaNormalForce(model, radius, deflection)
```

`chronoFialaNormalForce(model, radius, deflection)` evaluates the static vertical reaction (N) of a `ChronoFialaModel` at radial compression `deflection` (m) on a wheel of unloaded `radius` (m), using either its piecewise-linear `verticalCurve` or `radialStiffness * deflection`.

## Import

```ts
import { chronoFialaNormalForce } from '@danielsimonjr/physjs';
```

## Details

- Validates `model` via `checkedChronoFiala` (requiring `model.model === "chronoFiala"`), positive `radius`, and `0 <= deflection <= radius`.
- When `model.verticalCurve` is provided (monotonic `[deflection, load]` pairs), interpolates linearly along the table; otherwise returns `model.radialStiffness * deflection`.
- Tire vertical damping (`tireDamping`) is applied separately by a physical carrier and is not included in this static law.

### TypeScript signatures

```ts
function chronoFialaNormalForce(model: ChronoFialaModel, radius: number, deflection: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { chronoFialaNormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate linear static vertical reaction of a Chrono Fiala tire at `0.02 m` deflection.

**In[1]:=**
```ts
const chronoFiala = {
  model: 'chronoFiala',
  width: 0.22,
  radialStiffness: 220000,
  rollingLever: 0.005,
  longitudinalStiffness: 90000,
  lateralStiffness: 70000,
  minFriction: 0.6,
  maxFriction: 0.9,
  referenceFriction: 0.8
};
const fz = chronoFialaNormalForce(chronoFiala, 0.35, 0.02);
assert.equal(fz, 4400);
console.log(fz);
```
**Out[1]=**
```text
4400
```

### Scope

When `verticalCurve` is supplied, interpolates the tabulated load-deflection curve instead of linear `radialStiffness`.

**In[2]:=**
```ts
const chronoFiala = {
  model: 'chronoFiala',
  width: 0.22,
  radialStiffness: 220000,
  rollingLever: 0.005,
  longitudinalStiffness: 90000,
  lateralStiffness: 70000,
  minFriction: 0.6,
  maxFriction: 0.9,
  referenceFriction: 0.8
};
const nonlinear = {
  ...chronoFiala,
  verticalCurve: [[0, 0], [0.02, 3000], [0.04, 8000]]
};
const fz = chronoFialaNormalForce(nonlinear, 0.35, 0.03);
assert.equal(fz, 5500);
console.log(fz);
```
**Out[2]=**
```text
5500
```

### Properties and Relations

Zero deflection gives zero vertical load.

**In[3]:=**
```ts
const chronoFiala = {
  model: 'chronoFiala',
  width: 0.22,
  radialStiffness: 220000,
  rollingLever: 0.005,
  longitudinalStiffness: 90000,
  lateralStiffness: 70000,
  minFriction: 0.6,
  maxFriction: 0.9,
  referenceFriction: 0.8
};
const f0 = chronoFialaNormalForce(chronoFiala, 0.35, 0);
assert.equal(f0, 0);
console.log(f0);
```
**Out[3]=**
```text
0
```

### Possible Issues

Deflection exceeding `radius`, negative deflection, or wrong model throws `RangeError`.

**In[4]:=**
```ts
const chronoFiala = {
  model: 'chronoFiala',
  width: 0.22,
  radialStiffness: 220000,
  rollingLever: 0.005,
  longitudinalStiffness: 90000,
  lateralStiffness: 70000,
  minFriction: 0.6,
  maxFriction: 0.9,
  referenceFriction: 0.8
};
const errs = [];
for (const fn of [
  () => chronoFialaNormalForce(chronoFiala, 0.35, 0.4),
  () => chronoFialaNormalForce(chronoFiala, 0.35, -0.01),
  () => chronoFialaNormalForce({ ...chronoFiala, model: 'fiala' }, 0.35, 0.02)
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

See [`loadFialaTireJson`](loadFialaTireJson.md) to import Chrono Fiala JSON files and [`evaluateTire`](evaluateTire.md) for tangential Fiala brush forces.

[`loadFialaTireJson`](loadFialaTireJson.md) · [`evaluateTire`](evaluateTire.md) · [`tmeasyNormalForce`](tmeasyNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/chrono-fiala.ts#L106`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/chrono-fiala.ts#L106)

<!-- END GENERATED -->
