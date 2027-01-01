[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / Box3DMixCallback

# Box3DMixCallback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-patch.ts:1424`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/box-patch.ts#L1424)

**Usage**

```ts
type Box3DMixCallback
```

Custom friction or restitution mixer for live `box3DContactHooks` pairs and mesh patches.

## Import

```ts
import type { Box3DMixCallback } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type Box3DMixCallback = (
  valueA: number,
  materialIdA: number,
  valueB: number,
  materialIdB: number
) => number;
```

## See Also

[`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`applyWind`](applyWind.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md) · [`BoxBodyFrame`](BoxBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-patch.ts#L1424`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/box-patch.ts#L1424)

<!-- END GENERATED -->
