[PhysJS Reference](../../index.md) / [Collision](index.md) / validateShape

# validateShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:30`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shapes.ts#L30)

**Usage**

```ts
validateShape(shape)
```

Checks a shape against its `SHAPES` row: a known type, exactly that row's parameters, every number within its rule, and the kernel's own check (a polygon must be convex and counter-clockwise). Throws a `TypeError` or `RangeError` naming the parameter.

## Import

```ts
import { validateShape } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function validateShape(shape: ShapeDescriptor): void
```

## See Also

[`roundedConvexHull`](roundedConvexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md) · [`aabbOverlap`](aabbOverlap.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L30`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/shapes.ts#L30)

<!-- END GENERATED -->
