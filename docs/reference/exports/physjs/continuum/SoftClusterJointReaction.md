[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftClusterJointReaction

# SoftClusterJointReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cluster-constraint.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cluster-constraint.ts#L43)

**Usage**

```ts
interface SoftClusterJointReaction
```

Reactions at the two ends of a soft cluster joint.

## Import

```ts
import type { SoftClusterJointReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftClusterJointReaction
```

## Public Members

<a id="member-type"></a>
- `readonly type: "fixed" | "distance" | "rope" | "spring" | "hinge" | "spherical" | "revolute" | "prismatic"` — *Unverified: no doc comment*
<a id="member-a"></a>
- `readonly a: SoftClusterJointSide` — *Unverified: no doc comment*
<a id="member-b"></a>
- `readonly b: SoftClusterJointSide` — *Unverified: no doc comment*
<a id="member-distance"></a>
- `readonly distance: number` — Distance between anchors before integration.
<a id="member-angleerror"></a>
- `readonly angleError: number` — Magnitude of constrained angular mismatch in radians.
<a id="member-warmstarted"></a>
- `readonly warmStarted?: boolean` — For joints requesting warm starts, whether a nonzero seed was applied.
<a id="member-axis"></a>
- `readonly axis?: SoftClusterAxisReaction` — Slider or hinge coordinate, absent when its orientation is singular.

## See Also

[`SoftClusterJointSide`](SoftClusterJointSide.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cluster-constraint.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/soft-cluster-constraint.ts#L43)

<!-- END GENERATED -->
