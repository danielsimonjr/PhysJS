[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposePolygon

# decomposePolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/decomposition.ts#L198)

**Usage**

```ts
decomposePolygon(vertices, options)
```

Split a simple polygon and optional holes into convex pieces. Consecutive vertices form the edges. The closing vertex may be omitted or repeated.

## Import

```ts
import { decomposePolygon } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function decomposePolygon(vertices: DecompositionVertices, options?: PolygonDecompositionOptions): ColliderDescriptor[]
```

## See Also

[`convexDecomposition`](convexDecomposition.md) · [`ConvexDecompositionOptions`](ConvexDecompositionOptions.md) · [`decomposeMesh`](decomposeMesh.md) · [`DecompositionOptions`](DecompositionOptions.md) · [`DecompositionVertices`](DecompositionVertices.md) · [`MeshDecompositionOptions`](MeshDecompositionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/decomposition.ts#L198)

<!-- END GENERATED -->
