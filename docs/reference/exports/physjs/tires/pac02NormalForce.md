[PhysJS Reference](../../index.md) / [Tires](index.md) / pac02NormalForce

# pac02NormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:312`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tmeasy.ts#L312)

**Usage**

```ts
pac02NormalForce(model, radius, deflection)
```

`pac02NormalForce(model, radius, deflection)` evaluates the static vertical force (N) of a `Pac02Model` at radial deflection `deflection` (m) on a wheel of unloaded `radius` (m), incorporating the `LCZ` scaling coefficient, optional quadratic stiffness, and optional `bottoming` stop or `bottomingCurve`.

## Import

```ts
import { pac02NormalForce } from '@danielsimonjr/physjs';
```

## Details

- Computes `deflection * (radialStiffness + (radialQuadratic ?? 0) * deflection) * (coefficients.LCZ ?? 1) + rim`, where `rim` comes from `model.bottoming` or from a piecewise-linear `bottomingCurve` (endpoint force held). Supplying both throws `RangeError`.
- Throws `RangeError` if `model.model !== "pac02"`, `radius <= 0`, `deflection < 0`, `deflection > radius`, or `bottoming.radius >= radius`.

### TypeScript signatures

```ts
function pac02NormalForce(model: Pac02Model, radius: number, deflection: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { pac02NormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute static vertical load for a PAC02 tire at `0.02 m` deflection.

**In[1]:=**
```ts
const pac02 = {
  model: 'pac02',
  width: 0.22,
  nominalLoad: 4000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  useMode: 4,
  coefficients: {
    PCX1: 1.65, PDX1: 1.1, PKX1: 20, PEX1: 0.1,
    PCY1: 1.3, PDY1: 1.0, PKY1: -15, PKY2: 2.0, PEY1: -0.5,
    PTX1: 2.0, PTX2: 1.5, PTX3: -0.2,
    PTY1: 2.2, PTY2: 1.8
  }
};
const fz = pac02NormalForce(pac02, 0.32, 0.02);
assert.equal(fz, 4000);
console.log(fz);
```
**Out[1]=**
```text
4000
```

### Scope

Scaling coefficient `LCZ` scales the carcass vertical force proportionally.

**In[2]:=**
```ts
const pac02 = {
  model: 'pac02',
  width: 0.22,
  nominalLoad: 4000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  useMode: 4,
  coefficients: {
    PCX1: 1.65, PDX1: 1.1, PKX1: 20, PEX1: 0.1,
    PCY1: 1.3, PDY1: 1.0, PKY1: -15, PKY2: 2.0, PEY1: -0.5,
    PTX1: 2.0, PTX2: 1.5, PTX3: -0.2,
    PTY1: 2.2, PTY2: 1.8
  }
};
const stiff = { ...pac02, coefficients: { ...pac02.coefficients, LCZ: 1.25 } };
const fBase = pac02NormalForce(pac02, 0.32, 0.02);
const fScaled = pac02NormalForce(stiff, 0.32, 0.02);
assert.equal(fBase, 4000);
assert.equal(fScaled, 5000);
assert.equal(fScaled / fBase, 1.25);
console.log(fBase, fScaled);
```
**Out[2]=**
```text
4000 5000
```

### Properties and Relations

Supports an explicit piecewise `bottomingCurve` when `bottoming` is omitted.

**In[3]:=**
```ts
const pac02 = {
  model: 'pac02',
  width: 0.22,
  nominalLoad: 4000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  useMode: 4,
  coefficients: {
    PCX1: 1.65, PDX1: 1.1, PKX1: 20, PEX1: 0.1,
    PCY1: 1.3, PDY1: 1.0, PKY1: -15, PKY2: 2.0, PEY1: -0.5,
    PTX1: 2.0, PTX2: 1.5, PTX3: -0.2,
    PTY1: 2.2, PTY2: 1.8
  }
};
const withCurve = { ...pac02, bottomingCurve: [[0.06, 0], [0.08, 4000]] };
const fBefore = pac02NormalForce(withCurve, 0.32, 0.05);
const fOn = pac02NormalForce(withCurve, 0.32, 0.07);
assert.equal(fBefore, 10000);
assert.ok(Math.abs(fOn - 16000) < 1e-9);
assert.equal(Math.round(fOn), 16000);
console.log(fBefore, Math.round(fOn));
```
**Out[3]=**
```text
10000 16000
```

### Possible Issues

Non-PAC02 model or out-of-range deflection throws `RangeError`.

**In[4]:=**
```ts
const pac02 = {
  model: 'pac02',
  width: 0.22,
  nominalLoad: 4000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  useMode: 4,
  coefficients: {
    PCX1: 1.65, PDX1: 1.1, PKX1: 20, PEX1: 0.1,
    PCY1: 1.3, PDY1: 1.0, PKY1: -15, PKY2: 2.0, PEY1: -0.5,
    PTX1: 2.0, PTX2: 1.5, PTX3: -0.2,
    PTY1: 2.2, PTY2: 1.8
  }
};
const errs = [];
for (const fn of [
  () => pac02NormalForce({ ...pac02, model: 'pac89' }, 0.32, 0.02),
  () => pac02NormalForce(pac02, 0.32, 0.5)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`stepPac02Tire`](stepPac02Tire.md), [`loadPac02Tir`](loadPac02Tir.md), and [`pac02RelaxationLengths`](pac02RelaxationLengths.md) for PAC2002 workflows.

[`stepPac02Tire`](stepPac02Tire.md) · [`loadPac02Tir`](loadPac02Tir.md) · [`pac02RelaxationLengths`](pac02RelaxationLengths.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L312`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tmeasy.ts#L312)

<!-- END GENERATED -->
