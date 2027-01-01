[PhysJS Reference](../../index.md) / [Tires](index.md) / stepTMsimpleTire

# stepTMsimpleTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:283`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tires.ts#L283)

**Usage**

```ts
stepTMsimpleTire(tire, input, bristles, dt)
```

`stepTMsimpleTire(tire, input, bristles, dt)` advances a prescribed `TMsimpleModel` wheel by one timestep `dt`, updating its 2-component tread bristle displacements `[sx, sy]` (m) and returning `TireForces` plus `{ next: [sx, sy] }`.

## Import

```ts
import { stepTMsimpleTire } from '@danielsimonjr/physjs';
```

## Details

- Requires `tire.model === "tmsimple"` (`RangeError("expected a TMsimple tire")` otherwise), a 2-component finite `bristles` array (m), and positive `dt`.
- Works directly with models produced by `estimateTMsimpleTire(options).tire` as well as custom `TMsimpleModel` objects.
- Leaves the caller's `bristles` array unmodified and returns updated bristle displacements in `next`.

### TypeScript signatures

```ts
function stepTMsimpleTire(tire: TMsimpleModel, input: TireInput, bristles: readonly number[], dt: number): { rollingTorque: number; next: Pair; slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { estimateTMsimpleTire, stepTMsimpleTire } from '@danielsimonjr/physjs';
```

### Basic Examples

Estimate a passenger TMsimple tire and step it forward from relaxed bristles `[0, 0]`.

**In[1]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const res = stepTMsimpleTire(tire, {
  normalLoad: 3500, friction: 0.85, radius,
  longitudinalSpeed: 10, lateralSpeed: 0.5, angularSpeed: 10.5 / radius
}, [0, 0], 0.01);
assert.ok(res.longitudinalForce > 0 && res.lateralForce < 0);
assert.equal(res.next.length, 2);
console.log(res.longitudinalForce > 0, res.lateralForce < 0, res.next.length);
```
**Out[1]=**
```text
true true 2
```

### Scope

Feed `next` across consecutive steps at low speed where elastic tread damping governs traction.

**In[2]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'truck', ratedLoad: 25000, mass: 45, width: 0.295, aspectRatio: 0.8, rimDiameter: 0.5715
});
const input = { normalLoad: 15000, friction: 0.8, radius, longitudinalSpeed: 0.05, lateralSpeed: 0, angularSpeed: 0.3 };
const a = stepTMsimpleTire(tire, input, [0, 0], 0.01);
const b = stepTMsimpleTire(tire, input, a.next, 0.01);
assert.ok(b.longitudinalForce > 0 && Number.isFinite(b.next[0]));
console.log(b.longitudinalForce > 0, Number.isFinite(b.next[0]));
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Supports optional `deflection` (m) and `camber` (rad) overrides in `input`.

**In[3]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const r = stepTMsimpleTire(tire, {
  normalLoad: 3500, friction: 0.8, radius, deflection: 0.015, camber: 0.04,
  longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 10 / (radius - 0.015)
}, [0, 0], 0.01);
assert.equal(r.deflection, 0.015);
assert.equal(r.camber, 0.04);
console.log(r.deflection, r.camber);
```
**Out[3]=**
```text
0.015 0.04
```

### Possible Issues

Passing a non-TMsimple tire model or non-positive `dt` throws `RangeError`.

**In[4]:=**
```ts
const { radius, tire } = estimateTMsimpleTire({
  category: 'passenger', ratedLoad: 6000, mass: 12, width: 0.215, aspectRatio: 0.6, rimDiameter: 0.4064
});
const inp = { normalLoad: 3500, friction: 0.8, radius, longitudinalSpeed: 5, lateralSpeed: 0, angularSpeed: 15 };
const errs = [];
for (const fn of [
  () => stepTMsimpleTire({ ...tire, model: 'tmeasy' }, inp, [0, 0], 0.01),
  () => stepTMsimpleTire(tire, inp, [0, 0], -0.01)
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

See [`estimateTMsimpleTire`](estimateTMsimpleTire.md) to generate a tire from load/dimensions and [`tmsimpleNormalForce`](tmsimpleNormalForce.md) for the static vertical force law.

[`estimateTMsimpleTire`](estimateTMsimpleTire.md) · [`tmsimpleNormalForce`](tmsimpleNormalForce.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L283`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/tires.ts#L283)

<!-- END GENERATED -->
