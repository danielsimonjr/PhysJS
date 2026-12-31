[PhysJS Reference](../../index.md) / [Collision](index.md) / validateShape

# validateShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shapes.ts#L30)

**Usage**

```ts
validateShape(shape)
```

Checks a shape against its `SHAPES` row: a known type, exactly that row's parameters, every number within its rule, and the kernel's own check (a polygon must be convex and counter-clockwise). Throws a `TypeError` or `RangeError` naming the parameter.

## Import

```ts
import { validateShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function validateShape(shape: ShapeDescriptor): void
```

## See Also

[`roundedConvexHull`](roundedConvexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/shapes.ts#L30)

<!-- END GENERATED -->
