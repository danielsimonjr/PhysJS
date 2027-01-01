[PhysJS Reference](../../index.md) / [Continuum](index.md) / CohesivePoint

# CohesivePoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/cohesive.ts:39`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/cohesive.ts#L39)

**Usage**

```ts
interface CohesivePoint
```

State at a point on a cohesive interface.

## Import

```ts
import type { CohesivePoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CohesivePoint
```

## Public Members

<a id="member-area"></a>
- `area: number` — Weight in reference m².
<a id="member-gap"></a>
- `gap: number[]` — World upper minus lower face displacement in m and current mean unit normal.
<a id="member-normal"></a>
- `normal: number[]` — *Unverified: no doc comment*
<a id="member-opening"></a>
- `opening: number` — Signed normal separation in m, positive in tension.
<a id="member-slip"></a>
- `slip: number[]` — Tangential separation in world metres. After release, tangential traction divided by shear stiffness, retained only for elastic memory.
<a id="member-traction"></a>
- `traction: number[]` — Internal traction on the upper side per reference area in world Pa.
<a id="member-peak"></a>
- `peak: number` — Largest effective separation to date in m, including this trial.
<a id="member-damage"></a>
- `damage: number` — *Unverified: no doc comment*
<a id="member-elastic"></a>
- `elastic: number` — Stored and dissipated energy densities in J/m².
<a id="member-dissipated"></a>
- `dissipated: number` — *Unverified: no doc comment*
<a id="member-sliding"></a>
- `sliding?: ShellSlidingPoint` — Present after full damage when finite sliding is enabled.

## See Also

[`CohesiveInterface`](CohesiveInterface.md) · [`CohesiveLaw`](CohesiveLaw.md) · [`CohesiveResponse`](CohesiveResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cohesive.ts#L39`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/cohesive.ts#L39)

<!-- END GENERATED -->
