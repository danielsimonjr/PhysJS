[PhysJS Reference](../../index.md) / [Core Types](index.md) / RoundedBoxShape

# RoundedBoxShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/shape.ts#L87)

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
- Source [`core/src/types/shape.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/shape.ts#L87)

<!-- END GENERATED -->
