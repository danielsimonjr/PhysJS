[PhysJS Reference](../../index.md) / [Core Types](index.md) / RoundedRectangleShape

# RoundedRectangleShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/shape.ts#L100)

**Usage**

```ts
interface RoundedRectangleShape
```

A rectangle swept by a disc. Half extents describe the inner rectangle.

## Import

```ts
import type { RoundedRectangleShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RoundedRectangleShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "roundedRectangle"` — *Unverified: no doc comment*
<a id="member-borderradius"></a>
- `readonly borderRadius: number` — Positive radius added outside the rectangle, in metres.
<a id="member-halfextents"></a>
- `readonly halfExtents: NumericInput` — Half the size along each body axis, `[x, y]`, metres, each > 0.

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/shape.ts#L100)

<!-- END GENERATED -->
