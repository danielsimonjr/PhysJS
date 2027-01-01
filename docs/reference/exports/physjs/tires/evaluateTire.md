[PhysJS Reference](../../index.md) / [Tires](index.md) / evaluateTire

# evaluateTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:262`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tires.ts#L262)

**Usage**

```ts
evaluateTire(tire, input)
```

`evaluateTire(tire, input)` evaluates steady-state contact-patch tire forces and moments (`TireForces`) for a single prescribed wheel operating state across any supported `TireModel` (`fiala`, `pacejka`, `tmeasy`, `tmsimple`, `pac89`, `pac02`, or `chronoFiala`), using an initially relaxed tread.

## Import

```ts
import { evaluateTire } from '@danielsimonjr/physjs';
```

## Details

- Validates `tire` via `checkedTire` and `input` (`radius`, `normalLoad`, `friction`, `longitudinalSpeed`, `lateralSpeed`, `angularSpeed`, plus optional tread-specific `camber`, `deflection`, `time`, and `side`).
- Returns `{ slipRatio, slipAngle, longitudinalForce, lateralForce, aligningMoment, utilization }` in SI units (`N`, `N m`, `rad`), plus optional tread-model fields (`effectiveRadius`, `deflection`, `camber`, `overturningMoment`, `rollingTorque`, and PAC02 saturation/relaxation fields).
- Positive `slipAngle` corresponds to rightward lateral velocity relative to the road. For `fiala` and `pacejka` it produces a negative (restoring) `lateralForce`, and longitudinal and lateral forces share a Coulomb friction disk (`utilization` in `[0, 1]`).
- A `pac02` tire with `relaxation` configured cannot be evaluated here (`RangeError`); use `stepPac02Tire`.
- Throws `RangeError` for unsupported models, out-of-range values (such as `deflection > radius`, `|camber| >= pi/2`, `side` on non-PAC02, `time` on non-TMeasy/TMsimple), or force overflow, and `TypeError` for unknown keys or missing/non-numeric values.

### TypeScript signatures

```ts
function evaluateTire(tire: TireModel, input: TireInput): TireForces
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { evaluateTire } from '@danielsimonjr/physjs';
```

### Basic Examples

Evaluate a Pacejka Magic Formula tire under combined driving slip and lateral slip.

**In[1]:=**
```ts
const tire = {
  model: 'pacejka',
  longitudinalStiffness: 90000,
  lateralStiffness: 60000,
  trail: 0.03
};
const out = evaluateTire(tire, {
  normalLoad: 4000,
  friction: 1.0,
  radius: 0.32,
  longitudinalSpeed: 10,
  lateralSpeed: 0.5,
  angularSpeed: 33
});
assert.ok(out.slipRatio > 0 && out.longitudinalForce > 0);
assert.ok(out.slipAngle > 0 && out.lateralForce < 0);
assert.ok(out.utilization > 0 && out.utilization <= 1);
console.log(out.longitudinalForce > 0, out.lateralForce < 0, out.utilization <= 1);
```
**Out[1]=**
```text
true true true
```

### Scope

Evaluate a simple Fiala brush tire with finite `width` and `slidingFraction < 1`.

**In[2]:=**
```ts
const fiala = {
  model: 'fiala',
  longitudinalStiffness: 80000,
  lateralStiffness: 55000,
  width: 0.2,
  slidingFraction: 0.8
};
const out = evaluateTire(fiala, {
  normalLoad: 3500,
  friction: 0.9,
  radius: 0.33,
  longitudinalSpeed: 12,
  lateralSpeed: 0.6,
  angularSpeed: 12 / 0.33
});
assert.ok(Math.abs(out.slipRatio) < 1e-12);
assert.ok(out.lateralForce < 0 && out.aligningMoment > 0);
console.log(Math.abs(out.slipRatio) < 1e-12, out.lateralForce < 0, out.aligningMoment > 0);
```
**Out[2]=**
```text
true true true
```

### Properties and Relations

Zero normal load produces zero forces and zero utilization.

**In[3]:=**
```ts
const tire = { model: 'pacejka', longitudinalStiffness: 80000, lateralStiffness: 60000 };
const out = evaluateTire(tire, {
  normalLoad: 0,
  friction: 1.0,
  radius: 0.32,
  longitudinalSpeed: 10,
  lateralSpeed: 1,
  angularSpeed: 35
});
assert.equal(out.longitudinalForce, 0);
assert.equal(out.lateralForce, 0);
assert.equal(out.utilization, 0);
console.log(out.longitudinalForce, out.lateralForce, out.utilization);
```
**Out[3]=**
```text
0 0 0
```

### Possible Issues

Passing `deflection` on a non-tread model, `side` on a non-PAC02 model, or an unknown model name throws `RangeError`.

**In[4]:=**
```ts
const base = { normalLoad: 3000, friction: 1, radius: 0.3, longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 30 };
const errs = [];
for (const fn of [
  () => evaluateTire({ model: 'pacejka', longitudinalStiffness: 8e4, lateralStiffness: 6e4 }, { ...base, deflection: 0.02 }),
  () => evaluateTire({ model: 'fiala', longitudinalStiffness: 8e4, lateralStiffness: 6e4 }, { ...base, side: 'left' }),
  () => evaluateTire({ model: 'unknown', longitudinalStiffness: 8e4, lateralStiffness: 6e4 }, base)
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

See [`stepTMeasyTire`](stepTMeasyTire.md), [`stepTMsimpleTire`](stepTMsimpleTire.md), [`stepPac89Tire`](stepPac89Tire.md), and [`stepPac02Tire`](stepPac02Tire.md) for stateful tread stepping.

[`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepPac02Tire`](stepPac02Tire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L262`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tires.ts#L262)

<!-- END GENERATED -->
