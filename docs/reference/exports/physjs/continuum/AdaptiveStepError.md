[PhysJS Reference](../../index.md) / [Continuum](index.md) / AdaptiveStepError

# AdaptiveStepError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L132)

**Usage**

```ts
new AdaptiveStepError(report, cause?)
```

`new AdaptiveStepError(report, cause?)` records a failed adaptive integration: `stepAdaptive` throws it when error control cannot cover the requested interval within the step and attempt limits, attaching the full `AdaptiveStepReport` and, when the final trial's implicit solve failed, the underlying solver error as `cause`.

## Import

```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';
```

## Details

- Subclass of `RangeError`; `name` is set to `'AdaptiveStepError'`, and a `catch` of `RangeError` also intercepts it.
- `report` is the readonly `AdaptiveStepReport` of the failed `stepAdaptive` call: `method` (`'sdirk2' | 'backward-euler'`), `reason` (`'completed' | 'minimum-step' | 'attempt-limit' | 'no-progress'`; never `'completed'` at a throw), `accepted` and `rejected` trial counts, `solverFailures` and `solves`, `elapsed` (seconds covered by accepted trials, even when the call rolls back), `minAcceptedStep` and `maxAcceptedStep` (seconds), `maxError` (largest accepted scaled local error, dimensionless), `lastError` (most recent trial error, `Infinity` when an implicit solve failed), and `nextStep` (proposed next macro step, seconds).
- The message is exactly `"Adaptive step failed (<reason>) after <accepted> accepted and <rejected> rejected steps"`.
- `cause` holds the most recent trial's implicit-solve failure — a `NewtonFailure`, `InvalidDeformation` (for example `RangeError: Collapsed beam chord`) or `SparseSolveError` — when that last rejected trial failed with a solver error. Tolerance-driven failures, and the `'attempt-limit'` and `'no-progress'` throws, pass no cause, so `cause` is `undefined`.
- `stepAdaptive` is the only thrower. It throws with `'minimum-step'` when a rejected trial ran at `minStep`, `'attempt-limit'` when `accepted + rejected` reaches `maxAttempts`, and `'no-progress'` when the loop target stops advancing within clock resolution.
- The interrupted `stepAdaptive` call leaves the model unchanged: accepted trials are discarded, so the caller can retry with loosened controls while the attached report still shows the covered `elapsed`.

### TypeScript signatures

```ts
class AdaptiveStepError
new AdaptiveStepError(report: AdaptiveStepReport, cause?: unknown): AdaptiveStepError
```

## Public Members

<a id="member-report"></a>
- `readonly report: AdaptiveStepReport` — Readonly `AdaptiveStepReport` with the failure `reason`, accepted and rejected step counts, `solverFailures` and `solves`, `elapsed` in seconds, the accepted step range in seconds, and the dimensionless `maxError`/`lastError` error measures; see [`AdaptiveStepReport`](AdaptiveStepReport.md).
<a id="member-name"></a>
- `name: string` — Always `'AdaptiveStepError'`.
<a id="member-message"></a>
- `message: string` — `"Adaptive step failed (<reason>) after <accepted> accepted and <rejected> rejected steps"`.
<a id="member-stack"></a>
- `stack?: string` — Inherited from `Error`; captures the throw site inside `stepAdaptive`.
<a id="member-cause"></a>
- `cause?: unknown` — The most recent trial's failed implicit solve — `NewtonFailure`, `InvalidDeformation` or `SparseSolveError` — when the last rejected trial failed with a solver error; `undefined` for tolerance-driven failures and for the `'attempt-limit'` and `'no-progress'` reasons.

## Examples

Additional imports for these examples

```ts
import { createSolid, createPlanarBeam, stepAdaptive } from '@danielsimonjr/physjs';
```

### Basic Examples

Construct the error directly and inspect its diagnostic fields.

**In[1]:=**
```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';

const err = new AdaptiveStepError({
  method: 'sdirk2',
  reason: 'minimum-step',
  accepted: 3,
  rejected: 12,
  solverFailures: 0,
  solves: 96,
  elapsed: 0.05,
  minAcceptedStep: 0.005,
  maxAcceptedStep: 0.02,
  maxError: 0.92,
  lastError: 4.6,
  nextStep: 0.005,
});
console.log(
  JSON.stringify({ name: err.name, message: err.message, reason: err.report.reason, lastError: err.report.lastError, cause: err.cause })
);

```
**Out[1]=**
```text
{"name":"AdaptiveStepError","message":"Adaptive step failed (minimum-step) after 3 accepted and 12 rejected steps","reason":"minimum-step","lastError":4.6}
```

Catch the error thrown by a rejected adaptive step and read its report.

**In[2]:=**
```ts
import { createSolid, stepAdaptive } from '@danielsimonjr/physjs';

function oscillator() {
  const s = createSolid({
    nodes: [
      { position: [0, 0, 0], fixed: [true, true, true] },
      { position: [1, 0, 0], fixed: [false, true, true] },
    ],
    elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
  });
  s.displacement[3] = 0.1;
  return s;
}

const s = oscillator();
try {
  stepAdaptive(s, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 });
} catch (e) {
  console.log(
    JSON.stringify({
      name: e.name,
      reason: e.report.reason,
      rejected: e.report.rejected,
      lastError: e.report.lastError,
      cause: e.cause,
    })
  );
}

```
**Out[2]=**
```text
{"name":"AdaptiveStepError","reason":"minimum-step","rejected":1,"lastError":7050.857907297627}
```

### Scope

Forward an underlying solver error through the standard `cause` option.

**In[3]:=**
```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';

function report() {
  return {
    method: 'sdirk2', reason: 'attempt-limit', accepted: 12, rejected: 88,
    solverFailures: 2, solves: 1200, elapsed: 0.03, minAcceptedStep: 0.001,
    maxAcceptedStep: 0.004, maxError: 0.2, lastError: Infinity, nextStep: 0.001,
  };
}
const cause = new Error('Broken linear solve');
const wrapped = new AdaptiveStepError(report(), cause);
console.log(
  JSON.stringify({ forwarded: wrapped.cause === cause, message: wrapped.message })
);

```
**Out[3]=**
```text
{"forwarded":true,"message":"Adaptive step failed (attempt-limit) after 12 accepted and 88 rejected steps"}
```

Different failure reasons produce different messages.

**In[4]:=**
```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';

function base() {
  return {
    method: 'sdirk2', reason: 'attempt-limit', accepted: 0, rejected: 0,
    solverFailures: 0, solves: 0, elapsed: 0, minAcceptedStep: 0,
    maxAcceptedStep: 0, maxError: 0, lastError: 0, nextStep: 0.001,
  };
}
const limited = new AdaptiveStepError({ ...base(), reason: 'attempt-limit', accepted: 4, rejected: 1 });
const stalled = new AdaptiveStepError({ ...base(), reason: 'no-progress', accepted: 0, rejected: 0 });
console.log(JSON.stringify([limited.message, stalled.message]));

```
**Out[4]=**
```text
["Adaptive step failed (attempt-limit) after 4 accepted and 1 rejected steps","Adaptive step failed (no-progress) after 0 accepted and 0 rejected steps"]
```

### Properties and Relations

The error is a `RangeError` and its report carries the full diagnostic key set.

**In[5]:=**
```ts
import { AdaptiveStepError } from '@danielsimonjr/physjs';

const err = new AdaptiveStepError({
  method: 'backward-euler', reason: 'attempt-limit', accepted: 2, rejected: 3,
  solverFailures: 0, solves: 9, elapsed: 0.02, minAcceptedStep: 0.005,
  maxAcceptedStep: 0.01, maxError: 0.4, lastError: 1.2, nextStep: 0.008,
});
const reportKeys = Object.keys(err.report).join(', ');
console.log(
  JSON.stringify({
    rangeError: err instanceof RangeError,
    typeError: err instanceof TypeError,
    stringForm: String(err),
    reportKeys,
  })
);

```
**Out[5]=**
```text
{"rangeError":true,"typeError":false,"stringForm":"AdaptiveStepError: Adaptive step failed (attempt-limit) after 2 accepted and 3 rejected steps","reportKeys":"method, reason, accepted, rejected, solverFailures, solves, elapsed, minAcceptedStep, maxAcceptedStep, maxError, lastError, nextStep"}
```

A report from a real thrown error preserves the step diagnostics even after the rollback.

**In[6]:=**
```ts
import { createSolid, stepAdaptive } from '@danielsimonjr/physjs';

function oscillator() {
  const s = createSolid({
    nodes: [
      { position: [0, 0, 0], fixed: [true, true, true] },
      { position: [1, 0, 0], fixed: [false, true, true] },
    ],
    elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
  });
  s.displacement[3] = 0.1;
  return s;
}

const s = oscillator();
try {
  stepAdaptive(s, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 });
} catch (e) {
  const r = e.report;
  console.log(
    JSON.stringify({
      method: r.method,
      elapsed: r.elapsed,
      minAcceptedStep: r.minAcceptedStep,
      maxAcceptedStep: r.maxAcceptedStep,
      maxError: r.maxError,
      lastError: r.lastError,
      nextStep: r.nextStep,
    })
  );
}

```
**Out[6]=**
```text
{"method":"sdirk2","elapsed":0,"minAcceptedStep":0,"maxAcceptedStep":0,"maxError":0,"lastError":7050.857907297627,"nextStep":0.5}
```

### Possible Issues

A failed adaptive step leaves the model state unchanged.

**In[7]:=**
```ts
import { createSolid, stepAdaptive } from '@danielsimonjr/physjs';

function oscillator() {
  const s = createSolid({
    nodes: [
      { position: [0, 0, 0], fixed: [true, true, true] },
      { position: [1, 0, 0], fixed: [false, true, true] },
    ],
    elements: [{ type: 'truss', nodes: [0, 1], area: 1, density: 2, young: 4 }],
  });
  s.displacement[3] = 0.0;
  s.velocity[3] = 0.2;
  return s;
}

const s = oscillator();
const before = structuredClone(s);
try {
  stepAdaptive(s, 0.5, { minStep: 0.5, relativeTolerance: 1e-8 });
} catch (e) {
  const unchanged =
    s.time === before.time &&
    s.displacement[3] === before.displacement[3] &&
    s.velocity[3] === before.velocity[3] &&
    s.reaction[3] === before.reaction[3];
  console.log(
    JSON.stringify({ unchanged, reason: e.report.reason, cause: e.cause })
  );
}

```
**Out[7]=**
```text
{"unchanged":true,"reason":"minimum-step"}
```

When an implicit stage solve fails, `cause` exposes the underlying solver error.

**In[8]:=**
```ts
import { createPlanarBeam, stepAdaptive } from '@danielsimonjr/physjs';

const beam = createPlanarBeam({
  nodes: [
    { position: [0, 0], fixed: [true, true, true] },
    { position: [1, 0], fixed: [true, true, true], prescribed: [-1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 1, area: 1, density: 1, iz: 1 }],
});

try {
  stepAdaptive(beam, 1, { minStep: 0.5, maxStep: 0.5 });
} catch (e) {
  console.log(
    JSON.stringify({
      reason: e.report.reason,
      solverFailures: e.report.solverFailures,
      cause: String(e.cause),
    })
  );
}

```
**Out[8]=**
```text
{"reason":"minimum-step","solverFailures":1,"cause":"RangeError: Collapsed beam chord"}
```

## See Also

See [`stepAdaptive`](stepAdaptive.md) for the controls and the successful-report case, [`AdaptiveStepReport`](AdaptiveStepReport.md) for the attached diagnostics, and [`NewtonFailure`](NewtonFailure.md) and [`SparseSolveError`](SparseSolveError.md) for the wrapped solver errors.

[`stepAdaptive`](stepAdaptive.md) · [`AdaptiveStepReport.reason`](AdaptiveStepReport.md#member-reason) · [`AdaptiveStepOptions.maxAttempts`](AdaptiveStepOptions.md#member-maxattempts) · `NewtonFailure` · [`SparseSolveError`](SparseSolveError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/adaptive.ts#L132)

<!-- END GENERATED -->
