[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftRecoveryReport

# SoftRecoveryReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-recovery.ts:68`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-recovery.ts#L68)

**Usage**

```ts
interface SoftRecoveryReport
```

Results of overlap recovery for a soft body step.

## Import

```ts
import type { SoftRecoveryReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftRecoveryReport
```

## Public Members

<a id="member-rigidoverlaps"></a>
- `readonly rigidOverlaps: SoftRigidOverlapContact[]` — Convex soft components against rigid volumes.
<a id="member-overlaps"></a>
- `readonly overlaps: SoftOverlapContact[]` — *Unverified: no doc comment*
<a id="member-shells"></a>
- `readonly shells: number` — Closed convex components available for overlap tests.
<a id="member-skipped"></a>
- `readonly skipped: number` — Open, degenerate, inverted, nonconvex or inconsistently wound components.
<a id="member-selfcrossings"></a>
- `readonly selfCrossings: number` — Already crossing self-contact facet pairs suppressed by selfStandDown.
<a id="member-invertedcells"></a>
- `readonly invertedCells: number` — Active cells with non-positive signed measure on bodies with live surfaces.
<a id="member-invertedpairs"></a>
- `readonly invertedPairs: number` — Self-contact pairs suppressed because at least one side touches an inverted cell.

## See Also

[`SoftOverlapContact`](SoftOverlapContact.md) · [`SoftOverlapSide`](SoftOverlapSide.md) · [`SoftRigidOverlapContact`](SoftRigidOverlapContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-recovery.ts#L68`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-recovery.ts#L68)

<!-- END GENERATED -->
