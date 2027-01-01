[PhysJS Reference](../../index.md) / [Collision](index.md) / frustumHull

# frustumHull

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/hull.ts:163`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/hull.ts#L163)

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

[`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`BodyOverlapOptions`](BodyOverlapOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/hull.ts#L163`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/hull.ts#L163)

<!-- END GENERATED -->
