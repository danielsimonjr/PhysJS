[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedConvexHull

# roundedConvexHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shapes.ts#L79)

**Usage**

```ts
roundedConvexHull(vertices, borderRadius)
```

Convex hull of a point cloud with its origin translated to the rounded volume centroid.

## Import

```ts
import { roundedConvexHull } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function roundedConvexHull(vertices: RoundedConvexPolyhedronShape["vertices"], borderRadius: number): RoundedConvexPolyhedronShape
```

## See Also

[`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`validateShape`](validateShape.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/shapes.ts#L79)

<!-- END GENERATED -->
