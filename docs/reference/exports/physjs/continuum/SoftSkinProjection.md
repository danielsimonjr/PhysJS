[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSkinProjection

# SoftSkinProjection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin-query.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-skin-query.ts#L15)

**Usage**

```ts
interface SoftSkinProjection
```

Point projected onto a deformable skin.

## Import

```ts
import type { SoftSkinProjection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSkinProjection
```

## Public Members

<a id="member-inside"></a>
- `readonly inside: boolean` — Nonzero winding of an oriented closed surface. Always false for an open surface.
<a id="member-distance"></a>
- `readonly distance: number` — Euclidean distance to the surface, in metres.
<a id="member-normal"></a>
- `readonly normal: readonly number[]` — *Unverified: no doc comment*
<a id="member-skin"></a>
- `readonly skin: SoftSkin` — *Unverified: no doc comment*
<a id="member-element"></a>
- `readonly element: number` — Original element ID, stable across index compaction.
<a id="member-barycentric"></a>
- `readonly barycentric: readonly number[]` — *Unverified: no doc comment*
<a id="member-topologyversion"></a>
- `readonly topologyVersion: number` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point: readonly number[]` — *Unverified: no doc comment*
<a id="member-velocity"></a>
- `readonly velocity: readonly number[]` — *Unverified: no doc comment*
<a id="member-particles"></a>
- `readonly particles: readonly number[]` — *Unverified: no doc comment*
<a id="member-weights"></a>
- `readonly weights: readonly number[]` — *Unverified: no doc comment*

## See Also

[`projectSoftSkin`](projectSoftSkin.md) · [`raycastSoftSkin`](raycastSoftSkin.md) · [`SoftSkinHit`](SoftSkinHit.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin-query.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/soft-skin-query.ts#L15)

<!-- END GENERATED -->
