[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterAxisReaction

# SoftClusterAxisReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-drive.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-cluster-drive.ts#L16)

**Usage**

```ts
interface SoftClusterAxisReaction
```

Motion and reaction along the free axis of a cluster joint.

## Import

```ts
import type { SoftClusterAxisReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterAxisReaction
```

## Public Members

<a id="member-position"></a>
- `readonly position: number` — Signed displacement at the start of the step in metres or radians.
<a id="member-initialspeed"></a>
- `readonly initialSpeed: number` — Relative velocity along the free axis, using the start-of-step Jacobian.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-motorimpulse"></a>
- `readonly motorImpulse: number` — Signed impulse applied on side B in N s or N m s.
<a id="member-limitimpulse"></a>
- `readonly limitImpulse: number` — *Unverified: no doc comment*
<a id="member-motoreffort"></a>
- `readonly motorEffort: number` — Mean force or torque over the step in N or N m.
<a id="member-limiteffort"></a>
- `readonly limitEffort: number` — *Unverified: no doc comment*

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-drive.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-cluster-drive.ts#L16)

<!-- END GENERATED -->
