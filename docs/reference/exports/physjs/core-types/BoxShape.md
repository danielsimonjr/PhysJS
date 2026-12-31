[PhysJS Reference](../../index.md) / [Core Types](index.md) / BoxShape

# BoxShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:14`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/shape.ts#L14)

**Usage**

```ts
interface BoxShape
```

A box centred on the body frame.

## Import

```ts
import type { BoxShape } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface BoxShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "box"` — Shape type.
<a id="member-halfextents"></a>
- `readonly halfExtents: NumericInput` — Half the size along each body axis, metres, each > 0.

## See Also

[`Capsule2dShape`](Capsule2dShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md) · [`CylinderShape`](CylinderShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L14`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/core/src/types/shape.ts#L14)

<!-- END GENERATED -->
