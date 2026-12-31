[PhysJS Reference](../../index.md) / [Core Types](index.md) / CapsuleShape

# CapsuleShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/core/src/types/shape.ts#L22)

**Usage**

```ts
interface CapsuleShape
```

A capsule along local +Y. Total height is `2 * (halfHeight + radius)`.

## Import

```ts
import type { CapsuleShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CapsuleShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "capsule"` — Shape type.
<a id="member-radius"></a>
- `readonly radius: number` — Radius of the caps and the cylinder, metres, > 0.
<a id="member-halfheight"></a>
- `readonly halfHeight: number` — Half the length of the cylindrical section only, metres, > 0.

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md) · [`CylinderShape`](CylinderShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/core/src/types/shape.ts#L22)

<!-- END GENERATED -->
