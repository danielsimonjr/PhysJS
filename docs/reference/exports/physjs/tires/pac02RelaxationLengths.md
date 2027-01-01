[PhysJS Reference](../../index.md) / [Tires](index.md) / pac02RelaxationLengths

# pac02RelaxationLengths

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pac02.ts:549`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/pac02.ts#L549)

**Usage**

```ts
pac02RelaxationLengths(tire, radius, normalLoad, camber?)
```

`pac02RelaxationLengths(tire, radius, normalLoad, camber?)` evaluates the native PAC2002 longitudinal and lateral relaxation length fits `{ longitudinal, lateral }` in metres at unloaded `radius` (m), `normalLoad` (N), and optional axle tilt `camber` (rad, default `0`).

## Import

```ts
import { pac02RelaxationLengths } from '@danielsimonjr/physjs';
```

## Details

- Requires a valid `Pac02Model` with positive `PTX1`, `PTY1`, `PTY2`, `LSGKP` and `LSGAL` (the `L` scale factors default to `1`); `PTX2` and `PTX3` default to `0`. `tire.relaxation` need not be set.
- Clips `camber` (rad, must satisfy `|camber| < pi/2`) to `tire.camberLimit ?? pi/60` before evaluating the Magic Formula length equations. Returns `{ longitudinal: 0, lateral: 0 }` when `normalLoad === 0` (off the ground).
- Throws `RangeError` for non-PAC02 models, non-positive `radius`, negative `normalLoad`, `|camber| >= pi/2`, or invalid/non-positive fitted relaxation lengths.

### TypeScript signatures

```ts
function pac02RelaxationLengths(tire: Pac02Model, radius: number, normalLoad: number, camber?: number): { longitudinal: number; lateral: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { pac02RelaxationLengths } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute longitudinal and lateral relaxation lengths at nominal load (`4000 N`) and zero camber.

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
const len = pac02RelaxationLengths(pac02, 0.32, 4000);
assert.ok(len.longitudinal > 0 && len.lateral > 0);
assert.equal(Number(len.longitudinal.toFixed(4)), 0.64);
assert.equal(Number(len.lateral.toFixed(4)), 0.5977);
console.log(Number(len.longitudinal.toFixed(4)), Number(len.lateral.toFixed(4)));
```
**Out[1]=**
```text
0.64 0.5977
```

### Scope

Passing `normalLoad = 0` returns zero relaxation lengths off the ground.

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
const off = pac02RelaxationLengths(pac02, 0.32, 0);
assert.deepEqual(off, { longitudinal: 0, lateral: 0 });
console.log(JSON.stringify(off));
```
**Out[2]=**
```text
{"longitudinal":0,"lateral":0}
```

### Properties and Relations

Camber beyond `camberLimit` (`pi/60` by default) is clipped to `camberLimit`, so larger upright camber angles yield the same clipped relaxation lengths.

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
const withPky3 = { ...pac02, coefficients: { ...pac02.coefficients, PKY3: 0.5 } };
const atLimit = pac02RelaxationLengths(withPky3, 0.32, 4000, Math.PI / 60);
const aboveLimit = pac02RelaxationLengths(withPky3, 0.32, 4000, 0.2);
assert.deepEqual(aboveLimit, atLimit);
assert.equal(Number(atLimit.lateral.toFixed(4)), 0.5821);
console.log(Number(atLimit.lateral.toFixed(4)), aboveLimit.lateral === atLimit.lateral);
```
**Out[3]=**
```text
0.5821 true
```

### Possible Issues

Non-PAC02 tire, negative `normalLoad`, or `|camber| >= pi/2` throws `RangeError`.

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
  () => pac02RelaxationLengths({ ...pac02, model: 'pac89' }, 0.32, 4000),
  () => pac02RelaxationLengths(pac02, 0.32, -10),
  () => pac02RelaxationLengths(pac02, 0.32, 4000, Math.PI / 2)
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

See [`stepPac02Tire`](stepPac02Tire.md) to step transient PAC02 relaxation and [`loadPac02Tir`](loadPac02Tir.md) to import PAC2002 `.tir` files.

[`stepPac02Tire`](stepPac02Tire.md) · [`loadPac02Tir`](loadPac02Tir.md) · [`pac02NormalForce`](pac02NormalForce.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pac02.ts#L549`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/pac02.ts#L549)

<!-- END GENERATED -->
