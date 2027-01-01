[PhysJS Reference](../../index.md) / [Core Types](index.md) / ConvexPolyhedronShape

# ConvexPolyhedronShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:66`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L66)

**Usage**

```ts
interface ConvexPolyhedronShape
```

Solid convex hull of at least four noncoplanar local points.

## Import

```ts
import type { ConvexPolyhedronShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ConvexPolyhedronShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "convexPolyhedron"` — *Unverified: no doc comment*
<a id="member-indices"></a>
- `readonly indices?: readonly NumericInput[]` — Optional outward-wound index triples of a closed convex surface. Their order defines face and edge identifiers for feature queries.
<a id="member-vertices"></a>
- `readonly vertices: readonly NumericInput[]` — *Unverified: no doc comment*

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`CylinderShape`](CylinderShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L66`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/core/src/types/shape.ts#L66)

<!-- END GENERATED -->
