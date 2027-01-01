[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellImpactError

# AncfShellImpactError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell-impact.ts#L85)

**Usage**

```ts
new AncfShellImpactError(reason, accepted, rejected, elapsed, cause)
```

RangeError subclass thrown when adaptive ANCF shell impact subdivision cannot complete an interval, leaving both coupled systems at their original state.

## Import

```ts
import { AncfShellImpactError } from '@danielsimonjr/physjs';
```

## Details

- Inspect the readonly reason property ('minimum-step' | 'attempt-limit' | 'no-progress') to diagnose why subdivision stopped.
- Exposes accepted and rejected substep counts plus elapsed time in seconds before the failure.
- Preserves an optional underlying cause via the standard Error cause option.

### TypeScript signatures

```ts
class AncfShellImpactError
new AncfShellImpactError(reason: "minimum-step" | "attempt-limit" | "no-progress", accepted: number, rejected: number, elapsed: number, cause?: unknown): AncfShellImpactError
```

## Public Members

<a id="member-reason"></a>
- `readonly reason: "minimum-step" | "attempt-limit" | "no-progress"` — *Unverified: no doc comment*
<a id="member-accepted"></a>
- `readonly accepted: number` — *Unverified: no doc comment*
<a id="member-rejected"></a>
- `readonly rejected: number` — *Unverified: no doc comment*
<a id="member-elapsed"></a>
- `readonly elapsed: number` — *Unverified: no doc comment*
<a id="member-name"></a>
- `name: string` — *Unverified: no doc comment*
<a id="member-message"></a>
- `message: string` — *Unverified: no doc comment*
<a id="member-stack"></a>
- `stack?: string` — *Unverified: no doc comment*
<a id="member-cause"></a>
- `cause?: unknown` — *Unverified: no doc comment*

## Examples

### Inspect Error Properties

Construct an AncfShellImpactError and inspect its diagnostic fields.

**In[1]:=**
```ts
import { AncfShellImpactError } from '@danielsimonjr/physjs';

const err = new AncfShellImpactError('minimum-step', 4, 2, 0.005);
({ name: err.name, reason: err.reason, accepted: err.accepted, rejected: err.rejected, elapsed: err.elapsed, message: err.message });
```
**Out[1]=**
```text
{"name":"AncfShellImpactError","reason":"minimum-step","accepted":4,"rejected":2,"elapsed":0.005,"message":"ANCF impact subdivision failed (minimum-step) after 4 accepted and 2 rejected steps"}
```

## See Also

[`AdaptiveStepError.report`](AdaptiveStepError.md#member-report) · [`AncfShellImpactError.reason`](AncfShellImpactError.md#member-reason) · [`AncfShellImpactError.elapsed`](AncfShellImpactError.md#member-elapsed)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/ancf-shell-impact.ts#L85)

<!-- END GENERATED -->
