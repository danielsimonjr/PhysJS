[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftSkinHit

# SoftSkinHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-skin-query.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-skin-query.ts#L8)

**Usage**

```ts
interface SoftSkinHit
```

Intersection with a soft skin.

## Import

```ts
import type { SoftSkinHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftSkinHit
```

## Public Members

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

[`projectSoftSkin`](projectSoftSkin.md) · [`raycastSoftSkin`](raycastSoftSkin.md) · [`SoftSkinProjection`](SoftSkinProjection.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-skin-query.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-skin-query.ts#L8)

<!-- END GENERATED -->
