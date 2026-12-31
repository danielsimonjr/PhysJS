[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxMixCallback

# BoxMixCallback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-material.ts#L36)

**Usage**

```ts
type BoxMixCallback
```

A pure friction or restitution mixer. Use a symmetric function since collider order and the number of calls can differ between solvers.

## Import

```ts
import type { BoxMixCallback } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type BoxMixCallback = (valueA: number, idA: bigint, valueB: number, idB: bigint) => number;
```

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxSurface`](BoxSurface.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/box-material.ts#L36)

<!-- END GENERATED -->
