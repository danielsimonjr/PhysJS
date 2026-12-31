[PhysJS Reference](../../index.md) / [Core Types](index.md) / PolygonShape

# PolygonShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/shape.ts#L58)

**Usage**

```ts
interface PolygonShape
```

A convex polygon, counter-clockwise, with its centroid at the body origin (2-D).

## Import

```ts
import type { PolygonShape } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface PolygonShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "polygon"` — Shape type.
<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — Corners `[x, y]`, at least three.

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/shape.ts#L58)

<!-- END GENERATED -->
