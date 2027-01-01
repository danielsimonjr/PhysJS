[PhysJS Reference](../../index.md) / [Collision](index.md) / TranslatingShape

# TranslatingShape

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/shape-pair.ts:270`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/shape-pair.ts#L270)

**Usage**

```ts
interface TranslatingShape
```

A placed shape translating at a fixed world velocity in metres per second.

## Import

```ts
import type { TranslatingShape } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TranslatingShape
```

## Public Members

<a id="member-velocity"></a>
- `readonly velocity?: NumericInput` — Defaults to zero.
<a id="member-shape"></a>
- `readonly shape: ShapeDescriptor` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position?: NumericInput` — World position, metres. Defaults to the origin.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — [angle] in 2D or a wxyz quaternion in 3D. Defaults to identity.

## See Also

[`castRayOnShape`](castRayOnShape.md) · [`castShapePair`](castShapePair.md) · [`ImpactOptions`](ImpactOptions.md) · [`PairCastHit`](PairCastHit.md) · [`PairCastOptions`](PairCastOptions.md) · [`projectPointOnShape`](projectPointOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/shape-pair.ts#L270`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/shape-pair.ts#L270)

<!-- END GENERATED -->
