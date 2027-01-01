[PhysJS Reference](../../index.md) / [Tires](index.md) / stepPac02Tire

# stepPac02Tire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:307`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L307)

**Usage**

```ts
stepPac02Tire(tire, input, bristles, dt, previousSlip?)
```

`stepPac02Tire(tire, input, bristles, dt, previousSlip?)` advances a prescribed PAC2002 (`Pac02Model`) tire by one timestep `dt`, updating its 2-component road-frame bristle memory `[sx, sy]` (m) and, when `tire.relaxation` is configured, its transported transient slip state `[relaxedSlipRatio, relaxedSlipAngle]`.

## Import

```ts
import { stepPac02Tire } from '@danielsimonjr/physjs';
```

## Details

- Requires `tire.model === "pac02"` (`RangeError("expected a PAC02 tire")` otherwise), 2-component finite `bristles` (m), and positive `dt`.
- For steady-state PAC02 tires (`tire.relaxation === undefined`), `previousSlip` must be omitted (passing it throws `RangeError("slip memory requires PAC02 relaxation")`).
- For transient PAC02 tires (`tire.relaxation` set to `"backwardEuler"` or `"exponential"`), `previousSlip` must be passed (`[0, 0]` initially, then `result.nextSlip` thereafter). Omitting it throws `TypeError`; a value outside the calibrated slip range throws `RangeError`. The returned object includes `next` (bristle memory) and `nextSlip: [relaxedSlipRatio, relaxedSlipAngle]`.

### TypeScript signatures

```ts
function stepPac02Tire(tire: Pac02Model, input: TireInput, bristles: readonly number[], dt: number, previousSlip?: readonly number[]): { slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; nextSlip?: readonly [number, number]; rollingTorque: number; next: Pair; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepPac02Tire } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a steady-state PAC02 tire and inspect longitudinal/lateral forces and `next` bristles.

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
const res = stepPac02Tire(pac02, {
  normalLoad: 4000, friction: 0.8, radius: 0.32,
  longitudinalSpeed: 10, lateralSpeed: 0.5, angularSpeed: 33
}, [0, 0], 0.01);
assert.ok(res.longitudinalForce > 0 && res.lateralForce < 0);
assert.equal(res.next.length, 2);
assert.equal(res.nextSlip, undefined);
console.log(res.longitudinalForce > 0, res.lateralForce < 0, res.nextSlip === undefined);
```
**Out[1]=**
```text
true true true
```

### Scope

Enable `relaxation` on a PAC02 tire and carry both `next` and `nextSlip` across steps.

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
const transient = { ...pac02, relaxation: 'exponential' };
const inp = { normalLoad: 4000, friction: 0.8, radius: 0.32, longitudinalSpeed: 10, lateralSpeed: 0.6, angularSpeed: 33 };
const r1 = stepPac02Tire(transient, inp, [0, 0], 0.01, [0, 0]);
const r2 = stepPac02Tire(transient, inp, r1.next, 0.01, r1.nextSlip);
assert.equal(r1.nextSlip.length, 2);
assert.ok(Math.abs(r2.relaxedSlipAngle) > Math.abs(r1.relaxedSlipAngle));
console.log(r1.nextSlip.length, Math.abs(r2.relaxedSlipAngle) > Math.abs(r1.relaxedSlipAngle));
```
**Out[2]=**
```text
2 true
```

### Properties and Relations

Accepts `side: "left" | "right"` to mirror asymmetric PAC02 measurements onto the opposite wheel side.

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
const inp = { normalLoad: 4000, friction: 0.8, radius: 0.32, longitudinalSpeed: 10, lateralSpeed: 0.4, angularSpeed: 32 };
const left = stepPac02Tire(pac02, { ...inp, side: 'left' }, [0, 0], 0.01);
const right = stepPac02Tire(pac02, { ...inp, side: 'right' }, [0, 0], 0.01);
assert.ok(Number.isFinite(left.lateralForce) && Number.isFinite(right.lateralForce));
console.log(Number.isFinite(left.lateralForce), Number.isFinite(right.lateralForce));
```
**Out[3]=**
```text
true true
```

### Possible Issues

Passing `previousSlip` without `tire.relaxation`, omitting `previousSlip` when `relaxation` is set, or passing a non-PAC02 tire throws.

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
const inp = { normalLoad: 4000, friction: 0.8, radius: 0.32, longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 31 };
const errs = [];
for (const fn of [
  () => stepPac02Tire(pac02, inp, [0, 0], 0.01, [0, 0]),
  () => stepPac02Tire({ ...pac02, relaxation: 'exponential' }, inp, [0, 0], 0.01),
  () => stepPac02Tire({ ...pac02, model: 'pac89' }, inp, [0, 0], 0.01)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`loadPac02Tir`](loadPac02Tir.md) to import `.tir` files, [`pac02NormalForce`](pac02NormalForce.md) for vertical load, and [`pac02RelaxationLengths`](pac02RelaxationLengths.md) for relaxation length fits.

[`loadPac02Tir`](loadPac02Tir.md) · [`pac02NormalForce`](pac02NormalForce.md) · [`pac02RelaxationLengths`](pac02RelaxationLengths.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L307`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L307)

<!-- END GENERATED -->
