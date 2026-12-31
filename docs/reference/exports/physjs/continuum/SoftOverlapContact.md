[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftOverlapContact

# SoftOverlapContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-recovery.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-recovery.ts#L36)

**Usage**

```ts
interface SoftOverlapContact
```

Geometry and correction data for two overlapping soft components.

## Import

```ts
import type { SoftOverlapContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftOverlapContact
```

## Public Members

<a id="member-a"></a>
- `readonly a: SoftOverlapSide` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: SoftOverlapSide` — *Unverified: no doc comment*
<a id="member-measure"></a>
- `readonly measure: number` — Intersection area (2D) or volume (3D) and centroid before integration.
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — Separating direction for B relative to A and linearized intrusion in metres.
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-targetspeed"></a>
- `readonly targetSpeed: number` — *Unverified: no doc comment*
<a id="member-pressurecells"></a>
- `readonly pressureCells?: number` — Number of independent pressure constraints when this patch was split.
<a id="member-pairresponse"></a>
- `readonly pairResponse?: "rapier-normal" | "rapier-gradient"` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Net impulse on B in N s. The default balanced law gives A its opposite.
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*

## See Also

[`SoftOverlapSide`](SoftOverlapSide.md) · [`SoftRecoveryReport`](SoftRecoveryReport.md) · [`SoftRigidOverlapContact`](SoftRigidOverlapContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-recovery.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-recovery.ts#L36)

<!-- END GENERATED -->
