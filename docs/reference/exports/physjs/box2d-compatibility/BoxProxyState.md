[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxProxyState

# BoxProxyState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-proxies.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-proxies.ts#L17)

**Usage**

```ts
interface BoxProxyState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { BoxProxyState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxProxyState
```

## Public Members

<a id="member-shapes"></a>
- `readonly shapes: ReadonlyMap<bigint, BoxProxy>` — Shape keys and pair entries use the recording's stored shape IDs.
<a id="member-traversal"></a>
- `readonly traversal?: Pick<BoxSweepState, "dims" | "discovery" | "bodyShapes">` — Includes ungrouped leaves and internal nodes because they consume proxy indices too. Absent on older command-order checkpoints.
<a id="member-pairs"></a>
- `readonly pairs: ReadonlyMap<bigint, ReadonlySet<bigint>>` — *Unverified: no doc comment*

## See Also

[`BoxProxy`](BoxProxy.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-proxies.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-proxies.ts#L17)

<!-- END GENERATED -->
