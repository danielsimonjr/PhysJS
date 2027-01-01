[PhysJS Reference](../../index.md) / [Collision](index.md) / convexDecomposition

# convexDecomposition

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:250`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/decomposition.ts#L250)

**Usage**

```ts
convexDecomposition(vertices, indices, options)
```

Accept packed vertices and indexed segment pairs in 2D or triangle triples in 3D. Interprets nested shells and loops by even-odd filling.

## Import

```ts
import { convexDecomposition } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function convexDecomposition(vertices: DecompositionVertices, indices: NumericInput, options: ConvexDecompositionOptions): ColliderDescriptor[]
```

## See Also

[`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) · [`decomposeMesh`](decomposeMesh.md) · [`decomposePolygon`](decomposePolygon.md) · [`DecompositionOptions`](DecompositionOptions.md) · [`DecompositionVertices`](DecompositionVertices.md) · [`MeshDecompositionOptions`](MeshDecompositionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L250`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/decomposition.ts#L250)

<!-- END GENERATED -->
