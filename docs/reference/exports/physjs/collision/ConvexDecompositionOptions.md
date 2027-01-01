[PhysJS Reference](../../index.md) / [Collision](index.md) / ConvexDecompositionOptions

# ConvexDecompositionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:76`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/decomposition.ts#L76)

**Usage**

```ts
type ConvexDecompositionOptions
```

Input options for the supported convex decomposition paths.

## Import

```ts
import type { ConvexDecompositionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ConvexDecompositionOptions =
  (DecompositionOptions & { readonly dims: 2 }) | (MeshDecompositionOptions & { readonly dims: 3 });
```

## See Also

[`convexDecomposition`](convexDecomposition.md) · [`decomposeMesh`](decomposeMesh.md) · [`decomposePolygon`](decomposePolygon.md) · [`DecompositionOptions`](DecompositionOptions.md) · [`DecompositionVertices`](DecompositionVertices.md) · [`MeshDecompositionOptions`](MeshDecompositionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L76`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/decomposition.ts#L76)

<!-- END GENERATED -->
