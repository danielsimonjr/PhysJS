[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxBodyCastOptions

# BoxBodyCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-body-query.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-body-query.ts#L51)

**Usage**

```ts
interface BoxBodyCastOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoxBodyCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxBodyCastOptions
```

## Public Members

<a id="member-maxfraction"></a>
- `readonly maxFraction?: number` — Fraction of the original translation available, in [0, 1].
<a id="member-canencroach"></a>
- `readonly canEncroach?: boolean` — Allow a probe already touching a surface to move one extra slop.
<a id="member-filter"></a>
- `readonly filter?: BoxQueryFilter` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*

## See Also

[`BoxBodyHit`](BoxBodyHit.md) · [`BoxBodyMoverOptions`](BoxBodyMoverOptions.md) · [`BoxBodyOptions`](BoxBodyOptions.md) · [`BoxBodyPlane`](BoxBodyPlane.md) · [`BoxBodyQueries`](BoxBodyQueries.md) · [`BoxBodyTransform`](BoxBodyTransform.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-body-query.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-body-query.ts#L51)

<!-- END GENERATED -->
