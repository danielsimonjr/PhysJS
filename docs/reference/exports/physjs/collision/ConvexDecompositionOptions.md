[PhysJS Reference](../../index.md) / [Collision](index.md) / ConvexDecompositionOptions

# ConvexDecompositionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/decomposition.ts#L38)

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
- Source [`functions/src/collision/decomposition.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/decomposition.ts#L38)

<!-- END GENERATED -->
