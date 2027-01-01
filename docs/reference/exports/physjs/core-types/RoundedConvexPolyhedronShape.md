[PhysJS Reference](../../index.md) / [Core Types](index.md) / RoundedConvexPolyhedronShape

# RoundedConvexPolyhedronShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:130`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L130)

**Usage**

```ts
interface RoundedConvexPolyhedronShape
```

A sphere-swept convex hull with vertices relative to the final centroid.

## Import

```ts
import type { RoundedConvexPolyhedronShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RoundedConvexPolyhedronShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "roundedConvexPolyhedron"` — *Unverified: no doc comment*
<a id="member-borderradius"></a>
- `readonly borderRadius: number` — Positive radius added outside the hull, in metres.
<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices?: readonly NumericInput[]` — Optional outward-wound index triples of a closed convex surface. Their order defines face and edge identifiers for feature queries.

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L130`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L130)

<!-- END GENERATED -->
