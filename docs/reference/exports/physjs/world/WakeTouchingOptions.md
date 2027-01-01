[PhysJS Reference](../../index.md) / [World](index.md) / WakeTouchingOptions

# WakeTouchingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/wake.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/wake.ts#L21)

**Usage**

```ts
interface WakeTouchingOptions
```

Options for {@link wakeTouching}.

## Import

```ts
import type { WakeTouchingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface WakeTouchingOptions
```

## Public Members

<a id="member-propagate"></a>
- `readonly propagate?: boolean` — Also wake sleeping dynamic bodies transitively linked through contacts or joints. Default true.
<a id="member-filter"></a>
- `readonly filter?: (contact: ContactManifold) => boolean` — Optional contact filter; return false to ignore a physical contact pair.

## See Also

[`wakeTouching`](wakeTouching.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md) · [`addCollider`](addCollider.md) · [`addColliders`](addColliders.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/wake.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/wake.ts#L21)

<!-- END GENERATED -->
