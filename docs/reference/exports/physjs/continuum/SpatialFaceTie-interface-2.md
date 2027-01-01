[PhysJS Reference](../../index.md) / [Continuum](index.md) / SpatialFaceTie

# SpatialFaceTie

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-face-tie.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-face-tie.ts#L25)

**Usage**

```ts
interface SpatialFaceTie
```

Tie a point node to three moving corner nodes. Rotations remain free.

## Import

```ts
import type { SpatialFaceTie } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SpatialFaceTie
```

## Public Members

<a id="member-node"></a>
- `readonly node: number` — Point node.
<a id="member-face"></a>
- `readonly face: readonly number[]` — Ordered triangle indices, with normal (B-A) × (C-A).
<a id="member-weights"></a>
- `readonly weights?: readonly number[]` — Three nonnegative barycentric weights summing to one. Defaults to the reference projection of the point onto the triangle.
<a id="member-offset"></a>
- `readonly offset?: number` — Signed normal offset in m. Defaults to the point's reference height.

## See Also

[`spatialFaceTie`](spatialFaceTie.md) · [`SpatialFaceTieResult`](SpatialFaceTieResult.md) · [`SpatialFaceTies`](SpatialFaceTies.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-face-tie.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/spatial-face-tie.ts#L25)

<!-- END GENERATED -->
