[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxMixCallback

# BoxMixCallback

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-material.ts#L38)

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

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxSurface`](BoxSurface.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`materialMixHooks`](materialMixHooks.md) · [`MaterialMixOptions`](MaterialMixOptions.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-material.ts#L38)

<!-- END GENERATED -->
