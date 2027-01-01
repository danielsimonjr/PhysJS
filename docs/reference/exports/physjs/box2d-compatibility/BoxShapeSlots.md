[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxShapeSlots

# BoxShapeSlots

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-chain-slots.ts:5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-chain-slots.ts#L5)

**Usage**

```ts
interface BoxShapeSlots
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoxShapeSlots } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxShapeSlots
```

## Public Members

<a id="member-worldindex"></a>
- `readonly worldIndex: number` — Zero-based native world slot.
<a id="member-free"></a>
- `readonly free: readonly bigint[]` — Last issued ID in each free slot, next allocation at the end.
<a id="member-live"></a>
- `readonly live: ReadonlyMap<bigint, ColliderHandle>` — Oldest to newest attachment order within each body.
<a id="member-chains"></a>
- `readonly chains: ReadonlyMap<bigint, ChainHandle>` — *Unverified: no doc comment*

## See Also

[`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-chain-slots.ts#L5`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-chain-slots.ts#L5)

<!-- END GENERATED -->
