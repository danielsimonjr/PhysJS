[PhysJS Reference](../../index.md) / [Tires](index.md) / stepPac89Tire

# stepPac89Tire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/tires.ts:294`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L294)

**Usage**

```ts
stepPac89Tire(tire, input, bristles, dt)
```

`stepPac89Tire(tire, input, bristles, dt)` advances a prescribed Pacejka 1989 (`Pac89Model`) tire by one timestep `dt`, updating its 2-component road-frame bristle memory `[sx, sy]` (m) and returning `TireForces` plus `{ next: [sx, sy] }`.

## Import

```ts
import { stepPac89Tire } from '@danielsimonjr/physjs';
```

## Details

- Requires `tire.model === "pac89"` (`RangeError("expected a PAC89 tire")` otherwise), coefficient arrays `longitudinal` (`B0..B10`), `lateral` (`A0..A13`), and `aligning` (`C0..C17`), a 2-component finite `bristles` array (m), and positive `dt`.
- While PAC89 internal tables use kN, percent longitudinal slip, and degrees, all public inputs and returned `TireForces` remain strictly SI (`N`, `N m`, `rad`, `m/s`, `rad/s`).
- Clips camber to `tire.camberLimit ?? pi/60` internally and carries road-frame tread displacement through reverse and standstill.

### TypeScript signatures

```ts
function stepPac89Tire(tire: Pac89Model, input: TireInput, bristles: readonly number[], dt: number): { slipRatio: number; slipAngle: number; longitudinalForce: number; lateralForce: number; aligningMoment: number; utilization: number; effectiveRadius?: number; deflection?: number; camber?: number; overturningMoment?: number; longitudinalSaturation?: number; lateralSaturation?: number; longitudinalRelaxationLength?: number; lateralRelaxationLength?: number; relaxedSlipRatio?: number; relaxedSlipAngle?: number; rollingTorque: number; next: Pair; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepPac89Tire } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a PAC89 tire under combined slip and verify force directions and bristle memory output.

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
const res = stepPac89Tire(pac89, {
  normalLoad: 4000, friction: 0.8, radius: 0.32,
  longitudinalSpeed: 10, lateralSpeed: 0.5, angularSpeed: 36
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

Feed `next` into a subsequent step while driving in reverse.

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
const inp = { normalLoad: 4000, friction: 0.8, radius: 0.32, longitudinalSpeed: -6, lateralSpeed: 0.2, angularSpeed: -20 };
const r1 = stepPac89Tire(pac89, inp, [0, 0], 0.01);
const r2 = stepPac89Tire(pac89, inp, r1.next, 0.01);
assert.ok(Number.isFinite(r2.longitudinalForce) && Number.isFinite(r2.lateralForce));
console.log(Number.isFinite(r2.longitudinalForce), Number.isFinite(r2.lateralForce));
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Respects explicit `deflection` and `camber` in SI units (`m` and `rad`).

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
const r = stepPac89Tire(pac89, {
  normalLoad: 4000, friction: 0.8, radius: 0.32, deflection: 0.02, camber: 0.03,
  longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 10 / 0.3
}, [0, 0], 0.01);
assert.equal(r.deflection, 0.02);
assert.equal(r.camber, 0.03);
console.log(r.deflection, r.camber);
```
**Out[3]=**
```text
0.02 0.03
```

### Possible Issues

Passing a non-PAC89 model or `time` (TMeasy/TMsimple only) throws `RangeError`.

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
const inp = { normalLoad: 4000, friction: 0.8, radius: 0.32, longitudinalSpeed: 10, lateralSpeed: 0, angularSpeed: 31 };
const errs = [];
for (const fn of [
  () => stepPac89Tire({ ...pac89, model: 'pac02' }, inp, [0, 0], 0.01),
  () => stepPac89Tire(pac89, { ...inp, time: 0.1 }, [0, 0], 0.01)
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

See [`pac89NormalForce`](pac89NormalForce.md) for the static vertical force law and [`stepPac02Tire`](stepPac02Tire.md) for PAC2002.

[`pac89NormalForce`](pac89NormalForce.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`evaluateTire`](evaluateTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L294`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/tires.ts#L294)

<!-- END GENERATED -->
