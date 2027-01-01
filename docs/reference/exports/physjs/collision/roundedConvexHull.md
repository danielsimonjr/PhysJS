[PhysJS Reference](../../index.md) / [Collision](index.md) / roundedConvexHull

# roundedConvexHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L84)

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

[`convexHull`](convexHull.md) · [`convexPolygon`](convexPolygon.md) · [`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`validateShape`](validateShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L84)

<!-- END GENERATED -->
