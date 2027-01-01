[PhysJS Reference](../../index.md) / [Tires](index.md) / tmsimpleNormalForce

# tmsimpleNormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:300`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tmeasy.ts#L300)

**Usage**

```ts
tmsimpleNormalForce(model, radius, deflection)
```

`tmsimpleNormalForce(model, radius, deflection)` evaluates the static vertical load law (N) of a `TMsimpleModel` at radial deflection `deflection` (m) on a wheel of unloaded `radius` (m), including optional quadratic stiffness and rim bottoming.

## Import

```ts
import { tmsimpleNormalForce } from '@danielsimonjr/physjs';
```

## Details

- Applies the same static radial load curve as `tmeasyNormalForce`: `deflection * (radialStiffness + (radialQuadratic ?? 0) * deflection)` plus linear rim bottoming beyond `radius - bottoming.radius`.
- Pairs directly with `estimateTMsimpleTire`, whose generated model includes a rim bottoming stop at `rimRadius + 0.01 m` with `5 * radialStiffness`.
- Throws `RangeError` if `model.model !== "tmsimple"`, `deflection < 0`, `deflection > radius`, or `bottoming.radius >= radius`.

### TypeScript signatures

```ts
function tmsimpleNormalForce(model: TMsimpleModel, radius: number, deflection: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { estimateTMsimpleTire, tmsimpleNormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate static vertical force on an estimated passenger TMsimple tire.

**In[1]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const fz = tmsimpleNormalForce(tire, radius, 0.02);
assert.ok(Math.abs(fz - tire.radialStiffness * 0.02) < 1e-6);
assert.equal(Math.round(fz), 5814);
console.log(Math.round(fz));
```
**Out[1]=**
```text
5814
```

### Scope

Compression past the rim clearance engages the stiffer bottoming stop.

**In[2]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const clearance = radius - tire.bottoming.radius;
const atStop = tmsimpleNormalForce(tire, radius, clearance);
const pastStop = tmsimpleNormalForce(tire, radius, clearance + 0.01);
const extra = pastStop - atStop;
assert.ok(extra > 5 * tire.radialStiffness * 0.01);
console.log(extra > 5 * tire.radialStiffness * 0.01);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Static vertical force is monotonically non-decreasing with deflection and zero at zero deflection.

**In[3]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'truck', ratedLoad: 25000, mass: 45, width: 0.295, aspectRatio: 0.8, rimDiameter: 0.5715
});
const f0 = tmsimpleNormalForce(tire, radius, 0);
const f1 = tmsimpleNormalForce(tire, radius, 0.01);
const f2 = tmsimpleNormalForce(tire, radius, 0.02);
assert.equal(f0, 0);
assert.ok(f2 > f1 && f1 > 0);
console.log(f0, f2 > f1);
```
**Out[3]=**
```text
0 true
```

### Possible Issues

Passing a wrong model type or deflection exceeding `radius` throws `RangeError`.

**In[4]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const errs = [];
for (const fn of [
  () => tmsimpleNormalForce({ ...tire, model: 'tmeasy' }, radius, 0.01),
  () => tmsimpleNormalForce(tire, radius, radius + 0.01)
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

See [`estimateTMsimpleTire`](estimateTMsimpleTire.md) and [`stepTMsimpleTire`](stepTMsimpleTire.md) for TMsimple modeling.

[`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`tmeasyNormalForce`](tmeasyNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L300`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tmeasy.ts#L300)

<!-- END GENERATED -->
