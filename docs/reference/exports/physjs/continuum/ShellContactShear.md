[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellContactShear

# ShellContactShear

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-friction.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-friction.ts#L13)

**Usage**

```ts
interface ShellContactShear
```

Frictional contribution at one two-sided contact station.

## Import

```ts
import type { ShellContactShear } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellContactShear
```

## Public Members

<a id="member-state"></a>
- `state: "one-step" | "slip" | "stick"` — Elastic memory sticks below the Coulomb cap. One-step shear retains no elastic memory.
<a id="member-force"></a>
- `force: number[]` — Tangential force in N on the source, included in the point's force.
<a id="member-sourcemoment"></a>
- `sourceMoment: number[]` — Couples in N m about the two midsurface stations. Distribute with the corresponding nodal weights.
<a id="member-targetmoment"></a>
- `targetMoment: number[]` — *Unverified: no doc comment*
<a id="member-elasticslip"></a>
- `elasticSlip: number[]` — Tangential spring extension in world metres after return to the Coulomb cone.
<a id="member-elastic"></a>
- `elastic: number` — Stored energy and frictional loss during this increment in J.
<a id="member-loss"></a>
- `loss: number` — *Unverified: no doc comment*

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-friction.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/shell-friction.ts#L13)

<!-- END GENERATED -->
