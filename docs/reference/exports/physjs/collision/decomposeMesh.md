[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposeMesh

# decomposeMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:223`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/decomposition.ts#L223)

**Usage**

```ts
decomposeMesh(vertices, indices, options)
```

Indexed closed triangle mesh, including cavities and disconnected solids.

## Import

```ts
import { decomposeMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function decomposeMesh(vertices: DecompositionVertices, indices: NumericInput, options?: MeshDecompositionOptions): ColliderDescriptor[]
```

## See Also

[`convexDecomposition`](convexDecomposition.md) · [`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) · [`decomposePolygon`](decomposePolygon.md) · [`DecompositionOptions`](DecompositionOptions.md) · [`DecompositionVertices`](DecompositionVertices.md) · [`MeshDecompositionOptions`](MeshDecompositionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L223`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/decomposition.ts#L223)

<!-- END GENERATED -->
