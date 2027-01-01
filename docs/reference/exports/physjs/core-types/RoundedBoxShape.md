[PhysJS Reference](../../index.md) / [Core Types](index.md) / RoundedBoxShape

# RoundedBoxShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:93`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/shape.ts#L93)

**Usage**

```ts
interface RoundedBoxShape
```

A box swept by a sphere. Half extents describe the inner box.

## Import

```ts
import type { RoundedBoxShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RoundedBoxShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "roundedBox"` — *Unverified: no doc comment*
<a id="member-borderradius"></a>
- `readonly borderRadius: number` — Positive radius added outside the box, in metres.
<a id="member-halfextents"></a>
- `readonly halfExtents: NumericInput` — Half the size along each body axis, metres, each > 0.

## See Also

[`BoxShape`](BoxShape.md) · [`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L93`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/types/shape.ts#L93)

<!-- END GENERATED -->
