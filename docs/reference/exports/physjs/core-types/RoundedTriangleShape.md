[PhysJS Reference](../../index.md) / [Core Types](index.md) / RoundedTriangleShape

# RoundedTriangleShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L123)

**Usage**

```ts
interface RoundedTriangleShape
```

A solid obtained by sweeping a sphere over a non-collinear triangular core.

## Import

```ts
import type { RoundedTriangleShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RoundedTriangleShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "roundedTriangle"` — *Unverified: no doc comment*
<a id="member-borderradius"></a>
- `readonly borderRadius: number` — Positive radius added on both sides of the triangle, in metres.
<a id="member-vertices"></a>
- `readonly vertices: readonly [NumericInput, NumericInput, NumericInput]` — *Unverified: no doc comment*

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L123)

<!-- END GENERATED -->
