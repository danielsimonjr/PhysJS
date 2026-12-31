[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxContinuousImpact

# BoxContinuousImpact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-recording.ts:139`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-recording.ts#L139)

**Usage**

```ts
interface BoxContinuousImpact
```

Continuous impact with additional Box recovery data.

## Import

```ts
import type { BoxContinuousImpact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxContinuousImpact
```

## Public Members

<a id="member-recoveryradius"></a>
- `readonly recoveryRadius?: number` — Radius of the centroid proxy used to recover a deferred zero-time impact.
<a id="member-shapeida"></a>
- `readonly shapeIdA?: bigint` — Native shape IDs when available, in the chosen callback order.
<a id="member-shapeidb"></a>
- `readonly shapeIdB?: bigint` — *Unverified: no doc comment*
<a id="member-childindexa"></a>
- `readonly childIndexA?: number` — Native Box3D children and mesh or terrain faces when refining a sweep.
<a id="member-childindexb"></a>
- `readonly childIndexB?: number` — *Unverified: no doc comment*
<a id="member-triangleindexa"></a>
- `readonly triangleIndexA?: number` — *Unverified: no doc comment*
<a id="member-triangleindexb"></a>
- `readonly triangleIndexB?: number` — *Unverified: no doc comment*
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

[`BoxContactImpulse`](BoxContactImpulse.md) · [`BoxReplayOptions`](BoxReplayOptions.md) · [`inspectBoxRecording`](inspectBoxRecording.md) · [`replayBoxCommands`](replayBoxCommands.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-recording.ts#L139`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-recording.ts#L139)

<!-- END GENERATED -->
