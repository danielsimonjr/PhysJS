[PhysJS Reference](../../index.md) / [Tires](index.md) / stepTMeasyTire

# stepTMeasyTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:272`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tires.ts#L272)

**Usage**

```ts
stepTMeasyTire(tire, input, bristles, dt)
```

`stepTMeasyTire(tire, input, bristles, dt)` advances a prescribed `TMeasyModel` wheel by one timestep `dt`, updating its two-component elastic tread bristle memory `[sx, sy]` (m) and returning `TireForces` plus `{ next: [sx, sy] }` without mutating `bristles`.

## Import

```ts
import { stepTMeasyTire } from '@danielsimonjr/physjs';
```

## Details

- Requires `tire.model === "tmeasy"` (`RangeError("expected a TMeasy tire")` otherwise), a 2-component finite `bristles` vector `[longitudinal, lateral]` in metres, and positive `dt`.
- Evaluates combined-slip TMeasy curves interpolated across `nominalLoad` and `2 * nominalLoad`, applies optional `startup` ramp at `input.time`, and updates elastic tread deflection for smooth low-speed/standstill traction.
- Returns all `TireForces` fields together with `next`, a fresh 2-element array to pass as `bristles` on the next step.

### TypeScript signatures

```ts
function stepTMeasyTire(tire: TMeasyModel, input: TireInput, bristles: readonly number[], dt: number): { rollingTorque: number; next: Pair; slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepTMeasyTire } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a TMeasy tire from relaxed bristles `[0, 0]` and carry `next` into a second step.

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
const input = { normalLoad: 4000, friction: 0.8, radius: 0.33, longitudinalSpeed: 8, lateralSpeed: 0.4, angularSpeed: 26 };
const r1 = stepTMeasyTire(tmeasy, input, [0, 0], 0.01);
const r2 = stepTMeasyTire(tmeasy, input, r1.next, 0.01);
assert.equal(r1.next.length, 2);
assert.ok(r1.longitudinalForce > 0 && r1.lateralForce < 0);
assert.ok(r2.longitudinalForce > 0 && r2.effectiveRadius < 0.33);
console.log(r1.longitudinalForce > 0, r1.lateralForce < 0, r2.effectiveRadius < 0.33);
```
**Out[1]=**
```text
true true true
```

### Scope

Supports `camber` (rad) when `width` is specified, producing an `overturningMoment` and reporting `camber`.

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
const r = stepTMeasyTire(tmeasy, {
  normalLoad: 4000, friction: 0.8, radius: 0.33,
  longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 10 / 0.31, camber: 0.05
}, [0, 0], 0.01);
assert.equal(r.camber, 0.05);
assert.ok(Number.isFinite(r.overturningMoment));
console.log(r.camber, Number.isFinite(r.overturningMoment));
```
**Out[2]=**
```text
0.05 true
```

### Properties and Relations

The input `bristles` array is never mutated in place.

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
const bristles = [0.001, -0.002];
const r = stepTMeasyTire(tmeasy, {
  normalLoad: 4000, friction: 0.8, radius: 0.33,
  longitudinalSpeed: 5, lateralSpeed: 0.2, angularSpeed: 16
}, bristles, 0.01);
assert.deepEqual(bristles, [0.001, -0.002]);
assert.equal(r.next.length, 2);
console.log(JSON.stringify(bristles), r.next.length);
```
**Out[3]=**
```text
[0.001,-0.002] 2
```

### Possible Issues

Passing a non-TMeasy model, non-positive `dt`, or wrong bristle length throws.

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
const input = { normalLoad: 4000, friction: 0.8, radius: 0.33, longitudinalSpeed: 5, lateralSpeed: 0, angularSpeed: 15 };
const errs = [];
for (const fn of [
  () => stepTMeasyTire({ ...tmeasy, model: 'tmsimple' }, input, [0, 0], 0.01),
  () => stepTMeasyTire(tmeasy, input, [0, 0], 0),
  () => stepTMeasyTire(tmeasy, input, [0], 0.01)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`tmeasyNormalForce`](tmeasyNormalForce.md) for the static vertical force law and [`evaluateTire`](evaluateTire.md) for stateless evaluation.

[`tmeasyNormalForce`](tmeasyNormalForce.md) · [`evaluateTire`](evaluateTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L272`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tires.ts#L272)

<!-- END GENERATED -->
