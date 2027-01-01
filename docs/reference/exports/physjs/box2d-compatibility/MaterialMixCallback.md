[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / MaterialMixCallback

# MaterialMixCallback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L41)

**Usage**

```ts
type MaterialMixCallback
```

Live host friction or restitution mixer receiving numeric collider `userMaterialId`s (default 0).

## Import

```ts
import type { MaterialMixCallback } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type MaterialMixCallback = (
  valueA: number,
  materialIdA: number,
  valueB: number,
  materialIdB: number
) => number;
```

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxMixCallback`](BoxMixCallback.md) · [`BoxSurface`](BoxSurface.md) · [`materialMixHooks`](materialMixHooks.md) · [`MaterialMixOptions`](MaterialMixOptions.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/box-material.ts#L41)

<!-- END GENERATED -->
