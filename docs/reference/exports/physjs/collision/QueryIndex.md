[PhysJS Reference](../../index.md) / [Collision](index.md) / QueryIndex

# QueryIndex

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/query-index.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/query-index.ts#L30)

**Usage**

```ts
interface QueryIndex
```

Spatial index used to find candidates for scene queries.

## Import

```ts
import type { QueryIndex } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface QueryIndex
```

## Public Members

<a id="member-revision"></a>
- `readonly revision: number` — Counts complete captures. Creation captures revision one.
<a id="member-time"></a>
- `readonly time: number` — Captured simulation time, in seconds.
<a id="member-steps"></a>
- `readonly steps: number` — Captured step count.
<a id="member-size"></a>
- `readonly size: number` — Number of enabled colliders in this capture.
<a id="member-refresh"></a>
- `refresh(): void` — Atomically replace the tree with a new capture of the same source world.
<a id="member-raycast"></a>
- `raycast: (origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: queries.RayOptions) => queries.SceneRayHit` — *Unverified: no doc comment*
<a id="member-raycastall"></a>
- `raycastAll: (origin: NumericInput, direction: NumericInput, maxDistance?: number, filter?: queries.RayOptions) => queries.SceneRayHit[]` — *Unverified: no doc comment*
<a id="member-visitrayhits"></a>
- `visitRayHits: (origin: NumericInput, translation: NumericInput, visitor: (hit: queries.RayCastHit) => number, filter?: queries.RayOptions) => queries.CastVisit` — *Unverified: no doc comment*
<a id="member-pointquery"></a>
- `pointQuery: (point: NumericInput, filter?: queries.QueryFilter) => ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-projectpoint"></a>
- `projectPoint: (point: NumericInput, filter?: queries.ProjectionOptions) => queries.PointProjection` — *Unverified: no doc comment*
<a id="member-projectpointandgetfeature"></a>
- `projectPointAndGetFeature: (point: NumericInput, filter?: queries.QueryFilter) => queries.FeatureProjection` — *Unverified: no doc comment*
<a id="member-queryaabb"></a>
- `queryAabb: (min: NumericInput, max: NumericInput, filter?: queries.QueryFilter) => ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-overlap"></a>
- `overlap: (shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, filter?: queries.QueryFilter) => ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-overlapbody"></a>
- `overlapBody: (body: BodyHandle, options?: queries.BodyOverlapOptions) => ColliderHandle[]` — *Unverified: no doc comment*
<a id="member-castbody"></a>
- `castBody: (body: BodyHandle, displacement: NumericInput, options?: bodyQueries.BodyCastOptions) => bodyQueries.BodyCastHit` — *Unverified: no doc comment*
<a id="member-castbodyall"></a>
- `castBodyAll: (body: BodyHandle, displacement: NumericInput, options?: bodyQueries.BodyCastOptions) => bodyQueries.BodyCastHit[]` — *Unverified: no doc comment*
<a id="member-raycastbody"></a>
- `raycastBody: (body: BodyHandle, origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: bodyQueries.BodyRayOptions) => queries.SceneRayHit` — *Unverified: no doc comment*
<a id="member-shapecastbody"></a>
- `shapeCastBody: (body: BodyHandle, shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: bodyQueries.BodyShapeCastOptions) => queries.ShapeCastHit` — *Unverified: no doc comment*
<a id="member-projectpointonbody"></a>
- `projectPointOnBody: (body: BodyHandle, point: NumericInput, options?: bodyQueries.BodyProjectionOptions) => queries.PointProjection` — *Unverified: no doc comment*
<a id="member-collidemoverbody"></a>
- `collideMoverBody: (body: BodyHandle, shape: ShapeDescriptor, origin: NumericInput, options?: bodyQueries.BodyMoverOptions) => queries.MoverPlane[]` — *Unverified: no doc comment*
<a id="member-visitpointhits"></a>
- `visitPointHits: (point: NumericInput, visitor: queries.OverlapVisitor, filter?: queries.QueryFilter) => queries.OverlapVisit` — *Unverified: no doc comment*
<a id="member-visitaabb"></a>
- `visitAabb: (min: NumericInput, max: NumericInput, visitor: queries.OverlapVisitor, filter?: queries.QueryFilter) => queries.OverlapVisit` — *Unverified: no doc comment*
<a id="member-visitoverlaps"></a>
- `visitOverlaps: (shape: ShapeDescriptor, position: NumericInput, visitor: queries.OverlapVisitor, rotation?: NumericInput, filter?: queries.QueryFilter) => queries.OverlapVisit` — *Unverified: no doc comment*
<a id="member-collidemover"></a>
- `collideMover: (shape: ShapeDescriptor, origin: NumericInput, options?: queries.MoverOptions) => queries.MoverPlane[]` — *Unverified: no doc comment*
<a id="member-castmover"></a>
- `castMover: (shape: ShapeDescriptor, origin: NumericInput, translation: NumericInput, options?: queries.MoverCastOptions) => queries.MoverCastResult` — *Unverified: no doc comment*
<a id="member-shapecast"></a>
- `shapeCast: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: queries.CastOptions) => queries.ShapeCastHit` — *Unverified: no doc comment*
<a id="member-shapecastall"></a>
- `shapeCastAll: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: queries.CastOptions) => queries.ShapeCastHit[]` — *Unverified: no doc comment*
<a id="member-visitshapehits"></a>
- `visitShapeHits: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, visitor: (hit: queries.ShapeCastHit) => number, options?: queries.CastOptions) => queries.CastVisit` — *Unverified: no doc comment*

## See Also

[`createQueryIndex`](createQueryIndex.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/query-index.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/query-index.ts#L30)

<!-- END GENERATED -->
