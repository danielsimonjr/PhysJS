[PhysJS Reference](../../index.md) / [Core Types](index.md) / Capsule2dShape

# Capsule2dShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/shape.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/shape.ts#L48)

**Usage**

```ts
interface Capsule2dShape
```

A stadium along local +Y (2-D).

## Import

```ts
import type { Capsule2dShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Capsule2dShape
```

## Public Members

<a id="member-type"></a>
- `readonly type: "capsule2d"` — Shape type.
<a id="member-radius"></a>
- `readonly radius: number` — Radius of the caps, metres, > 0.
<a id="member-halfheight"></a>
- `readonly halfHeight: number` — Half the length of the straight section, metres, > 0.

## See Also

[`BoxShape`](BoxShape.md) · [`CapsuleShape`](CapsuleShape.md) · [`CircleShape`](CircleShape.md) · [`ConeShape`](ConeShape.md) · [`ConvexPolyhedronShape`](ConvexPolyhedronShape.md) · [`CylinderShape`](CylinderShape.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/shape.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/core/src/types/shape.ts#L48)

<!-- END GENERATED -->
