[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepAdaptive

# stepAdaptive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:266`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/adaptive.ts#L266)

**Usage**

```ts
stepAdaptive(model, dt, options)
```

Advance a supported nonlinear structure by adapting the time step over the requested interval.

## Import

```ts
import { stepAdaptive } from '@danielsimonjr/physjs';
```

## Details

- The function uses step doubling and commits the requested interval atomically.
- For an elastic solid without the special history or contact cases, the default integration method is `sdirk2`. You can request `backward-euler`.
- Set `maxStep` to cap accepted step sizes. The report includes the integration method, step counts and step sizes.

### TypeScript signatures

```ts
function stepAdaptive(s: AdaptiveModel, dt: number, options?: AdaptiveStepOptions): AdaptiveStepReport
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepAdaptive, createSolid } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance an elastic truss at rest with the default method.

**In[1]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
const report = stepAdaptive(solid, 0.125);
assert.equal(report.method, 'sdirk2');
assert.equal(report.reason, 'completed');
assert.equal(solid.time, 0.125);
console.log(report.method, solid.time);
```
**Out[1]=**
```text
sdirk2 0.125
```

### Scope

Choose backward Euler explicitly.

**In[2]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
const report = stepAdaptive(solid, 0.125, { method: 'backward-euler' });
assert.equal(report.method, 'backward-euler');
assert.equal(report.elapsed, 0.125);
console.log(report.method, report.elapsed);
```
**Out[2]=**
```text
backward-euler 0.125
```

### Properties and Relations

A step ceiling below the interval requires more than one accepted step.

**In[3]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
const report = stepAdaptive(solid, 0.25, { maxStep: 0.125 });
assert.equal(report.accepted, 2);
assert.equal(report.maxAcceptedStep, 0.125);
assert.equal(solid.time, 0.25);
console.log(report.accepted, report.maxAcceptedStep);
```
**Out[3]=**
```text
2 0.125
```

### Possible Issues

The minimum step must not exceed the maximum step.

**In[4]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
assert.throws(() => stepAdaptive(solid, 0.25, { minStep: 0.25, maxStep: 0.125 }), RangeError);
assert.equal(solid.time, 0);
console.log(solid.time);
```
**Out[4]=**
```text
0
```

## See Also

[`createSolid`](createSolid.md) · [`stepSolid`](stepSolid.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L266`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/adaptive.ts#L266)

<!-- END GENERATED -->
