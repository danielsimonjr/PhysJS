[PhysJS Reference](../../index.md) / [Tires](index.md) / pac89NormalForce

# pac89NormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:306`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tmeasy.ts#L306)

**Usage**

```ts
pac89NormalForce(model, radius, deflection)
```

`pac89NormalForce(model, radius, deflection)` evaluates the static vertical force (N) of a `Pac89Model` at radial deflection `deflection` (m) on a wheel of unloaded `radius` (m), including optional quadratic stiffness and rim bottoming.

## Import

```ts
import { pac89NormalForce } from '@danielsimonjr/physjs';
```

## Details

- Computes `deflection * (radialStiffness + (radialQuadratic ?? 0) * deflection)` plus linear rim bottoming when `model.bottoming` is defined and `deflection > radius - bottoming.radius`.
- Throws `RangeError` if `model.model !== "pac89"`, `radius <= 0`, `deflection < 0`, `deflection > radius`, or `bottoming.radius >= radius`.

### TypeScript signatures

```ts
function pac89NormalForce(model: Pac89Model, radius: number, deflection: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { pac89NormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute static vertical load for a PAC89 tire at `0.025 m` deflection.

**In[1]:=**
```ts
const pac89 = {
  model: 'pac89',
  width: 0.22,
  referenceFriction: 0.8,
  lateralStiffness: 120000,
  radialStiffness: 200000,
  longitudinal: [1.65, 0, 1688, 0, 229, 0, 0, 0, -10, 0, 0],
  lateral: [1.3, 0, 1688, 1784, 7.1, 0, -0.359, 1, 0, 0, 0, 0, 0, 0],
  aligning: [2.4, -2.72, -2.28, -1.86, -2.73, 0.11, -0.07, 0.643, -4.04, 0.015, -0.066, 0.945, 0.03, 0.07, 0.01, 0, 0, 0]
};
const fz = pac89NormalForce(pac89, 0.32, 0.025);
assert.equal(fz, 5000);
console.log(fz);
```
**Out[1]=**
```text
5000
```

### Scope

Evaluate with both quadratic radial stiffness and a rim bottoming stop.

**In[2]:=**
```ts
const pac89 = {
  model: 'pac89',
  width: 0.22,
  referenceFriction: 0.8,
  lateralStiffness: 120000,
  radialStiffness: 200000,
  longitudinal: [1.65, 0, 1688, 0, 229, 0, 0, 0, -10, 0, 0],
  lateral: [1.3, 0, 1688, 1784, 7.1, 0, -0.359, 1, 0, 0, 0, 0, 0, 0],
  aligning: [2.4, -2.72, -2.28, -1.86, -2.73, 0.11, -0.07, 0.643, -4.04, 0.015, -0.066, 0.945, 0.03, 0.07, 0.01, 0, 0, 0]
};
const m = { ...pac89, radialQuadratic: 400000, bottoming: { radius: 0.24, stiffness: 800000 } };
const fz = pac89NormalForce(m, 0.32, 0.09);
const expected = 0.09 * (200000 + 400000 * 0.09) + 800000 * 0.01;
assert.ok(Math.abs(fz - expected) < 1e-6);
assert.equal(Math.round(fz), 29240);
console.log(Math.round(fz));
```
**Out[2]=**
```text
29240
```

### Properties and Relations

At zero deflection, the static vertical reaction is exactly `0`.

**In[3]:=**
```ts
const pac89 = {
  model: 'pac89',
  width: 0.22,
  referenceFriction: 0.8,
  lateralStiffness: 120000,
  radialStiffness: 200000,
  longitudinal: [1.65, 0, 1688, 0, 229, 0, 0, 0, -10, 0, 0],
  lateral: [1.3, 0, 1688, 1784, 7.1, 0, -0.359, 1, 0, 0, 0, 0, 0, 0],
  aligning: [2.4, -2.72, -2.28, -1.86, -2.73, 0.11, -0.07, 0.643, -4.04, 0.015, -0.066, 0.945, 0.03, 0.07, 0.01, 0, 0, 0]
};
assert.equal(pac89NormalForce(pac89, 0.32, 0), 0);
console.log(pac89NormalForce(pac89, 0.32, 0));
```
**Out[3]=**
```text
0
```

### Possible Issues

Wrong model tag or out-of-range deflection throws `RangeError`.

**In[4]:=**
```ts
const pac89 = {
  model: 'pac89',
  width: 0.22,
  referenceFriction: 0.8,
  lateralStiffness: 120000,
  radialStiffness: 200000,
  longitudinal: [1.65, 0, 1688, 0, 229, 0, 0, 0, -10, 0, 0],
  lateral: [1.3, 0, 1688, 1784, 7.1, 0, -0.359, 1, 0, 0, 0, 0, 0, 0],
  aligning: [2.4, -2.72, -2.28, -1.86, -2.73, 0.11, -0.07, 0.643, -4.04, 0.015, -0.066, 0.945, 0.03, 0.07, 0.01, 0, 0, 0]
};
const errs = [];
for (const fn of [
  () => pac89NormalForce({ ...pac89, model: 'pac02' }, 0.32, 0.02),
  () => pac89NormalForce(pac89, 0.32, -0.01),
  () => pac89NormalForce(pac89, 0.32, 0.35)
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

See [`stepPac89Tire`](stepPac89Tire.md) for PAC89 tangential forces and [`pac02NormalForce`](pac02NormalForce.md) for PAC2002.

[`stepPac89Tire`](stepPac89Tire.md) · [`pac02NormalForce`](pac02NormalForce.md) · [`tmeasyNormalForce`](tmeasyNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L306`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tmeasy.ts#L306)

<!-- END GENERATED -->
