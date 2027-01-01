[PhysJS Reference](../../index.md) / [Continuum](index.md) / AdaptiveStepError

# AdaptiveStepError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/adaptive.ts#L132)

**Usage**

```ts
new AdaptiveStepError(report, cause?)
```

`new AdaptiveStepError(report, cause?)` is the error that `stepAdaptive` throws when it cannot cover the time interval within its limits. It holds the full step report.

## Import

```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';
```

## Details

- The class extends `RangeError`. Its `name` is `"AdaptiveStepError"`.
- `report.reason` is `"minimum-step"` when the smallest step still has too much error, `"attempt-limit"` when `maxAttempts` is used up, and `"no-progress"` when the time cannot advance.
- `cause` is the solver error of the last trial. It is present only when that trial failed in the implicit solver at the minimum step.
- The model keeps the state from before the call, because the result is written only after the full interval succeeds. `report.elapsed` is the time that the discarded steps covered.
- The message has the reason and the numbers of accepted and rejected steps.

### TypeScript signatures

```ts
class AdaptiveStepError
new AdaptiveStepError(report: AdaptiveStepReport, cause?: unknown): AdaptiveStepError
```

## Public Members

<a id="member-report"></a>
- `readonly report: AdaptiveStepReport` — The `AdaptiveStepReport`: the method, the reason, the counts of accepted, rejected and failed steps, and the time and error values. Times are in seconds.
<a id="member-name"></a>
- `name: string` — `"AdaptiveStepError"`.
<a id="member-message"></a>
- `message: string` — *Unverified: no doc comment*
<a id="member-stack"></a>
- `stack?: string` — *Unverified: no doc comment*
<a id="member-cause"></a>
- `cause?: unknown` — The solver error of the last trial, or `undefined`.

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { AdaptiveStepError, createSolid, stepAdaptive } from '@danielsimonjr/physjs';
```

### Basic Examples

Make the error from a report and read its message.

**In[1]:=**
```ts
const report = {
  method: 'sdirk2' as const,
  reason: 'minimum-step' as const,
  accepted: 3,
  rejected: 12,
  solverFailures: 0,
  solves: 90,
  elapsed: 0.05,
  minAcceptedStep: 0.005,
  maxAcceptedStep: 0.02,
  maxError: 0.92,
  lastError: 4.6,
  nextStep: 0.005,
};
const error = new AdaptiveStepError(report);
const { name, message } = error;
assert.equal(name, 'AdaptiveStepError');
assert.equal(message, 'Adaptive step failed (minimum-step) after 3 accepted and 12 rejected steps');
console.log(name, '|', message);
```
**Out[1]=**
```text
AdaptiveStepError | Adaptive step failed (minimum-step) after 3 accepted and 12 rejected steps
```

### Scope

Catch the error of `stepAdaptive`. One attempt is allowed, so the reason is `attempt-limit` with 1 rejected step.

**In[2]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
solid.displacement[3] = 0.1;
let report;
try {
  stepAdaptive(solid, 0.5, { maxAttempts: 1, relativeTolerance: 1e-8 });
} catch (error) {
  if (!(error instanceof AdaptiveStepError)) throw error;
  report = error.report;
}
assert.ok(report);
assert.equal(report.reason, 'attempt-limit');
assert.deepEqual([report.accepted, report.rejected], [0, 1]);
console.log(report.reason, report.accepted, report.rejected);
```
**Out[2]=**
```text
attempt-limit 0 1
```

### Properties and Relations

The model does not change. The displacement stays 0.1 m and the time stays 0 s.

**In[3]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
solid.displacement[3] = 0.1;
let threw = false;
try {
  stepAdaptive(solid, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 });
} catch (error) {
  threw = error instanceof AdaptiveStepError;
}
const state = [solid.displacement[3], solid.time];
assert.equal(threw, true);
assert.deepEqual(state, [0.1, 0]);
console.log(threw, state);
```
**Out[3]=**
```text
true [0.1,0]
```

The class is a `RangeError`, so a general handler also catches it.

**In[4]:=**
```ts
const report = {
  method: 'sdirk2' as const,
  reason: 'minimum-step' as const,
  accepted: 3,
  rejected: 12,
  solverFailures: 0,
  solves: 90,
  elapsed: 0.05,
  minAcceptedStep: 0.005,
  maxAcceptedStep: 0.02,
  maxError: 0.92,
  lastError: 4.6,
  nextStep: 0.005,
};
const error = new AdaptiveStepError(report);
const checks = [error instanceof RangeError, error instanceof AdaptiveStepError];
assert.deepEqual(checks, [true, true]);
console.log(checks);
```
**Out[4]=**
```text
[true,true]
```

### Possible Issues

A tolerance that is too strict is not a solver failure. The `cause` is then `undefined`, and the report explains the error: 0 solver failures.

**In[5]:=**
```ts
const solid = createSolid({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true] },
    { position: [1, 0, 0], fixed: [false, true, true] },
  ],
  elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
});
solid.displacement[3] = 0.1;
let caught;
try {
  stepAdaptive(solid, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 });
} catch (error) {
  caught = error;
}
assert.ok(caught instanceof AdaptiveStepError);
const { reason, solverFailures, lastError } = caught.report;
assert.equal(caught.cause, undefined);
assert.equal(reason, 'minimum-step');
assert.equal(solverFailures, 0);
assert.ok(lastError > 1);
console.log(reason, solverFailures, caught.cause === undefined);
```
**Out[5]=**
```text
minimum-step 0 true
```

## See Also

See [`stepAdaptive`](stepAdaptive.md), which throws this error, [`createSolid`](createSolid.md) for a model, and [`AncfShellImpactError`](AncfShellImpactError.md) for shell impacts.

[`stepAdaptive`](stepAdaptive.md) · [`createSolid`](createSolid.md) · [`AncfShellImpactError`](AncfShellImpactError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/adaptive.ts#L132)

<!-- END GENERATED -->
