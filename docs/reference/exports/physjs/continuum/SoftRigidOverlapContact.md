[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftRigidOverlapContact

# SoftRigidOverlapContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-recovery.ts:59`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-recovery.ts#L59)

**Usage**

```ts
interface SoftRigidOverlapContact
```

Overlap between a soft component and a rigid collider. A skin-only pressure row has zero measure and depth. Its point is the center of the positive vertex depths.

## Import

```ts
import type { SoftRigidOverlapContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftRigidOverlapContact
```

## Public Members

<a id="member-collider"></a>
- `readonly collider: ColliderHandle` — The rigid collider is side B, the soft surface side A.
<a id="member-rigidbody"></a>
- `readonly rigidBody: BodyHandle` — *Unverified: no doc comment*
<a id="member-angularimpulse"></a>
- `readonly angularImpulse: readonly number[]` — Reaction about the rigid body's origin before integration, in N m s.
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — Separating direction for B relative to A and linearized intrusion in metres.
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Net impulse on B in N s. The default balanced law gives A its opposite.
<a id="member-a"></a>
- `readonly a: SoftOverlapSide` — *Unverified: no doc comment*
<a id="member-measure"></a>
- `readonly measure: number` — Intersection area (2D) or volume (3D) and centroid before integration.
<a id="member-depth"></a>
- `readonly depth: number` — *Unverified: no doc comment*
<a id="member-targetspeed"></a>
- `readonly targetSpeed: number` — *Unverified: no doc comment*
<a id="member-pressurecells"></a>
- `readonly pressureCells?: number` — Number of independent pressure constraints when this patch was split.
<a id="member-pairresponse"></a>
- `readonly pairResponse?: "rapier-normal" | "rapier-gradient"` — *Unverified: no doc comment*
<a id="member-normalimpulse"></a>
- `readonly normalImpulse: number` — *Unverified: no doc comment*

## See Also

[`SoftOverlapContact`](SoftOverlapContact.md) · [`SoftOverlapSide`](SoftOverlapSide.md) · [`SoftRecoveryReport`](SoftRecoveryReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-recovery.ts#L59`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-recovery.ts#L59)

<!-- END GENERATED -->
