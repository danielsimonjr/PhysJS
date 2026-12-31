[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterJointSide

# SoftClusterJointSide

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-constraint.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cluster-constraint.ts#L32)

**Usage**

```ts
interface SoftClusterJointSide
```

Geometry and response at one end of a cluster joint.

## Import

```ts
import type { SoftClusterJointSide } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterJointSide
```

## Public Members

<a id="member-center"></a>
- `readonly center: readonly number[]` — *Unverified: no doc comment*
<a id="member-anchor"></a>
- `readonly anchor: readonly number[]` — *Unverified: no doc comment*
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Net linear impulse and angular impulse about this side's center.
<a id="member-angularimpulse"></a>
- `readonly angularImpulse: readonly number[]` — *Unverified: no doc comment*
<a id="member-particleimpulses"></a>
- `readonly particleImpulses?: readonly (readonly number[])[]` — On a cluster, one signed impulse per member in selection order, including pins.

## See Also

[`SoftClusterJointReaction`](SoftClusterJointReaction.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-constraint.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cluster-constraint.ts#L32)

<!-- END GENERATED -->
