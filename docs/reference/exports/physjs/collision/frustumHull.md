[PhysJS Reference](../../index.md) / [Collision](index.md) / frustumHull

# frustumHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/hull.ts:163`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/hull.ts#L163)

**Usage**

```ts
frustumHull(bottomRadius, topRadius, height, sides)
```

Inscribed regular frustum hull, centred at its volume centroid. A zero top radius gives a cone.

## Import

```ts
import { frustumHull } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function frustumHull(bottomRadius: number, topRadius: number, height: number, sides?: number): ConvexPolyhedronShape
```

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`CastVisit`](CastVisit.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/hull.ts#L163`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/hull.ts#L163)

<!-- END GENERATED -->
