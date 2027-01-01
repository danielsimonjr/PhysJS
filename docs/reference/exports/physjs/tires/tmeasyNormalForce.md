[PhysJS Reference](../../index.md) / [Tires](index.md) / tmeasyNormalForce

# tmeasyNormalForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:294`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tmeasy.ts#L294)

**Usage**

```ts
tmeasyNormalForce(model, radius, deflection)
```

`tmeasyNormalForce(model, radius, deflection)` evaluates the static vertical load law (N) of a `TMeasyModel` at radial compression `deflection` (m) on a wheel of unloaded `radius` (m), including optional quadratic stiffness and rim bottoming.

## Import

```ts
import { tmeasyNormalForce } from '@danielsimonjr/physjs';
```

## Details

- Computes `deflection * (radialStiffness + (radialQuadratic ?? 0) * deflection) + bottomingForce`, where `bottomingForce = bottoming.stiffness * max(0, deflection - (radius - bottoming.radius))` when `model.bottoming` is defined.
- Excludes suspension forces and tire damping (`tireDamping` is added separately by a physical carrier).
- Throws `RangeError` if `model.model !== "tmeasy"`, `radius <= 0`, `bottoming.radius >= radius`, `deflection < 0`, or `deflection > radius`.

### TypeScript signatures

```ts
function tmeasyNormalForce(model: TMeasyModel, radius: number, deflection: number): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { tmeasyNormalForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate linear static vertical force at `0.02 m` radial deflection.

**In[1]:=**
```ts
const tmeasy = {
  model: 'tmeasy',
  nominalLoad: 4000,
  maxLoad: 12000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  width: 0.22,
  longitudinal: {
    stiffness: [80000, 140000],
    peakForce: [4400, 8200],
    slidingForce: [3400, 6200],
    peakSlip: [0.12, 0.14],
    slidingSlip: [0.6, 0.7]
  },
  lateral: {
    stiffness: [65000, 110000],
    peakForce: [4000, 7400],
    slidingForce: [3200, 5800],
    peakSlip: [0.14, 0.16],
    slidingSlip: [0.6, 0.7]
  }
};
const fz = tmeasyNormalForce(tmeasy, 0.33, 0.02);
assert.equal(fz, 4000);
console.log(fz);
```
**Out[1]=**
```text
4000
```

### Scope

Include quadratic stiffening and rim bottoming stop past `radius - bottoming.radius`.

**In[2]:=**
```ts
const tmeasy = {
  model: 'tmeasy',
  nominalLoad: 4000,
  maxLoad: 12000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  width: 0.22,
  longitudinal: {
    stiffness: [80000, 140000],
    peakForce: [4400, 8200],
    slidingForce: [3400, 6200],
    peakSlip: [0.12, 0.14],
    slidingSlip: [0.6, 0.7]
  },
  lateral: {
    stiffness: [65000, 110000],
    peakForce: [4000, 7400],
    slidingForce: [3200, 5800],
    peakSlip: [0.14, 0.16],
    slidingSlip: [0.6, 0.7]
  }
};
const m = { ...tmeasy, radialQuadratic: 500000, bottoming: { radius: 0.23, stiffness: 1000000 } };
const beforeStop = tmeasyNormalForce(m, 0.33, 0.05);
const onStop = tmeasyNormalForce(m, 0.33, 0.11);
assert.equal(beforeStop, 0.05 * (200000 + 500000 * 0.05));
assert.ok(Math.abs(onStop - (0.11 * (200000 + 500000 * 0.11) + 1000000 * 0.01)) < 1e-6);
assert.equal(beforeStop, 11250);
assert.equal(Math.round(onStop), 38050);
console.log(beforeStop, Math.round(onStop));
```
**Out[2]=**
```text
11250 38050
```

### Properties and Relations

Zero deflection produces zero static vertical force.

**In[3]:=**
```ts
const tmeasy = {
  model: 'tmeasy',
  nominalLoad: 4000,
  maxLoad: 12000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  width: 0.22,
  longitudinal: {
    stiffness: [80000, 140000],
    peakForce: [4400, 8200],
    slidingForce: [3400, 6200],
    peakSlip: [0.12, 0.14],
    slidingSlip: [0.6, 0.7]
  },
  lateral: {
    stiffness: [65000, 110000],
    peakForce: [4000, 7400],
    slidingForce: [3200, 5800],
    peakSlip: [0.14, 0.16],
    slidingSlip: [0.6, 0.7]
  }
};
const f0 = tmeasyNormalForce(tmeasy, 0.33, 0);
assert.equal(f0, 0);
console.log(f0);
```
**Out[3]=**
```text
0
```

### Possible Issues

Deflection exceeding `radius`, negative deflection, or wrong model type throws `RangeError`.

**In[4]:=**
```ts
const tmeasy = {
  model: 'tmeasy',
  nominalLoad: 4000,
  maxLoad: 12000,
  referenceFriction: 0.8,
  radialStiffness: 200000,
  width: 0.22,
  longitudinal: {
    stiffness: [80000, 140000],
    peakForce: [4400, 8200],
    slidingForce: [3400, 6200],
    peakSlip: [0.12, 0.14],
    slidingSlip: [0.6, 0.7]
  },
  lateral: {
    stiffness: [65000, 110000],
    peakForce: [4000, 7400],
    slidingForce: [3200, 5800],
    peakSlip: [0.14, 0.16],
    slidingSlip: [0.6, 0.7]
  }
};
const errs = [];
for (const fn of [
  () => tmeasyNormalForce(tmeasy, 0.33, 0.4),
  () => tmeasyNormalForce(tmeasy, 0.33, -0.01),
  () => tmeasyNormalForce({ ...tmeasy, model: 'tmsimple' }, 0.33, 0.02)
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

See [`stepTMeasyTire`](stepTMeasyTire.md) for handling forces and [`tmsimpleNormalForce`](tmsimpleNormalForce.md), [`pac89NormalForce`](pac89NormalForce.md), [`pac02NormalForce`](pac02NormalForce.md), and [`chronoFialaNormalForce`](chronoFialaNormalForce.md) for other tire laws.

[`stepTMeasyTire`](stepTMeasyTire.md) · [`tmsimpleNormalForce`](tmsimpleNormalForce.md) · [`pac89NormalForce`](pac89NormalForce.md) · [`pac02NormalForce`](pac02NormalForce.md) · [`chronoFialaNormalForce`](chronoFialaNormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L294`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tmeasy.ts#L294)

<!-- END GENERATED -->
