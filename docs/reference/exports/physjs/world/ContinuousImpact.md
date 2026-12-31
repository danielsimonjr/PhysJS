[PhysJS Reference](../../index.md) / [World](index.md) / ContinuousImpact

# ContinuousImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/continuous.ts:45`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/continuous.ts#L45)

**Usage**

```ts
interface ContinuousImpact
```

Contact manifold with the time of first contact in the interval.

## Import

```ts
import type { ContinuousImpact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContinuousImpact
```

## Public Members

<a id="member-fraction"></a>
- `readonly fraction: number` — Fraction of this attempted interval at first touch, before numerical padding.
<a id="member-duration"></a>
- `readonly duration: number` — Duration of the attempted interval, in seconds.
<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — First collider; the lower handle of the pair.
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — Second collider.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — Body of `colliderA`.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Body of `colliderB`.
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — Unit normal pointing from A to B. Rolling patches use the first point's normal.
<a id="member-points"></a>
- `readonly points: readonly ContactPoint[]` — Contact points, deepest first except for persistent rolling slots. At most `COLLISION_DEFAULTS.maxManifoldPoints`.

## See Also

[`ContinuousOptions`](ContinuousOptions.md) · [`stepContinuous`](stepContinuous.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/continuous.ts#L45`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/continuous.ts#L45)

<!-- END GENERATED -->
