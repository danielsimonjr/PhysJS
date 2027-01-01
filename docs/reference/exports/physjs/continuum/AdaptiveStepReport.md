[PhysJS Reference](../../index.md) / [Continuum](index.md) / AdaptiveStepReport

# AdaptiveStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/adaptive.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/adaptive.ts#L110)

**Usage**

```ts
interface AdaptiveStepReport
```

Outcome of an adaptive integration step.

## Import

```ts
import type { AdaptiveStepReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AdaptiveStepReport
```

## Public Members

<a id="member-method"></a>
- `method: AdaptiveMethod` — *Unverified: no doc comment*
<a id="member-reason"></a>
- `reason: "minimum-step" | "attempt-limit" | "no-progress" | "completed"` — *Unverified: no doc comment*
<a id="member-accepted"></a>
- `accepted: number` — *Unverified: no doc comment*
<a id="member-rejected"></a>
- `rejected: number` — *Unverified: no doc comment*
<a id="member-solverfailures"></a>
- `solverFailures: number` — Rejections caused by failed implicit solves or excessive angular increments, included in rejected.
<a id="member-solves"></a>
- `solves: number` — Implicit stage solves attempted, including discarded trials.
<a id="member-elapsed"></a>
- `elapsed: number` — Interval covered by accepted trials in seconds, even when the call rolls back.
<a id="member-minacceptedstep"></a>
- `minAcceptedStep: number` — *Unverified: no doc comment*
<a id="member-maxacceptedstep"></a>
- `maxAcceptedStep: number` — *Unverified: no doc comment*
<a id="member-maxerror"></a>
- `maxError: number` — Largest accepted scaled local error.
<a id="member-lasterror"></a>
- `lastError: number` — Most recent trial error, or infinity if an implicit solve failed.
<a id="member-nextstep"></a>
- `nextStep: number` — Proposed next macro step in seconds.

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`stepAdaptive`](stepAdaptive.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/adaptive.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/adaptive.ts#L110)

<!-- END GENERATED -->
