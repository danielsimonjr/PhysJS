[PhysJS Reference](../../index.md) / [Collision](index.md) / validateShape

# validateShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/shapes.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L35)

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

[`convexHull`](convexHull.md) · [`convexPolygon`](convexPolygon.md) · [`roundedConvexHull`](roundedConvexHull.md) · [`roundedPolygon`](roundedPolygon.md) · [`roundedTriangle`](roundedTriangle.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shapes.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/shapes.ts#L35)

<!-- END GENERATED -->
