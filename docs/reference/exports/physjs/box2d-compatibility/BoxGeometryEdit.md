[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxGeometryEdit

# BoxGeometryEdit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-geometry.ts:524`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-geometry.ts#L524)

**Usage**

```ts
type BoxGeometryEdit
```

A host-only b3Shape_SetHull or b3Shape_SetMesh call. Data contains byteCount bytes starting at the native geometry header, without pointers.

## Import

```ts
import type { BoxGeometryEdit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BoxGeometryEdit = BoxHostPosition & { readonly data: Uint8Array } & (
    { readonly kind: 'hull' } | { readonly kind: 'mesh'; readonly scale: readonly number[] }
  );
```

## See Also

[`BoxQueryTag`](BoxQueryTag.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-geometry.ts#L524`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-geometry.ts#L524)

<!-- END GENERATED -->
