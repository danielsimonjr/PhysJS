[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / SHAPES

# SHAPES

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/shapes.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/catalog/shapes.ts#L54)

**Usage**

```ts
SHAPES
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { SHAPES } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const SHAPES: readonly [{ readonly type: 'cylinder'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'cone'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'convexPolyhedron'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 4; }; }; readonly indices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 4; }; readonly optional: true; }; }; }, { readonly type: 'sphere'; readonly dims: 3; readonly core: 'point'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'box'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly halfExtents: { readonly components: 3; readonly rule: 'positive'; }; }; }, { readonly type: 'capsule'; readonly dims: 3; readonly core: 'segment'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'circle'; readonly dims: 2; readonly core: 'point'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'rectangle'; readonly dims: 2; readonly core: 'polytope'; readonly params: { readonly halfExtents: { readonly components: 2; readonly rule: 'positive'; }; }; }, { readonly type: 'capsule2d'; readonly dims: 2; readonly core: 'segment'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'polygon'; readonly dims: 2; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 2; readonly rule: 'finite'; readonly points: { readonly min: 3; }; }; }; }, { readonly type: 'roundedBox'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly halfExtents: { readonly components: 3; readonly rule: 'positive'; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedCylinder'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedCone'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly radius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly halfHeight: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedTriangle'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 3; }; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedConvexPolyhedron'; readonly dims: 3; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 4; }; }; readonly indices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 4; }; readonly optional: true; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedRectangle'; readonly dims: 2; readonly core: 'polytope'; readonly params: { readonly halfExtents: { readonly components: 2; readonly rule: 'positive'; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'roundedPolygon'; readonly dims: 2; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 2; readonly rule: 'finite'; readonly points: { readonly min: 3; }; }; readonly borderRadius: { readonly components: 1; readonly scalar: true; readonly rule: 'positive'; }; }; }, { readonly type: 'triangle'; readonly dims: 3; readonly surface: true; readonly core: 'polytope'; readonly params: { readonly vertices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 3; }; }; }; }, { readonly type: 'segment'; readonly dims: 3; readonly surface: true; readonly core: 'segment'; readonly params: { readonly vertices: { readonly components: 3; readonly rule: 'finite'; readonly points: { readonly min: 2; }; }; }; }, { readonly type: 'segment2d'; readonly dims: 2; readonly surface: true; readonly core: 'segment'; readonly params: { readonly vertices: { readonly components: 2; readonly rule: 'finite'; readonly points: { readonly min: 2; }; }; }; }, { readonly type: 'halfSpace'; readonly dims: 3; readonly core: 'halfSpace'; readonly surface: true; readonly params: { readonly normal: { readonly components: 3; readonly rule: 'finite'; }; }; }, { readonly type: 'halfSpace2d'; readonly dims: 2; readonly core: 'halfSpace'; readonly surface: true; readonly params: { readonly normal: { readonly components: 2; readonly rule: 'finite'; }; }; }]
```

## See Also

[`ShapeType`](ShapeType.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_FIELDS`](BODY_FIELDS.md) · [`BODY_TYPES`](BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/shapes.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/catalog/shapes.ts#L54)

<!-- END GENERATED -->
