[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / materialMixHooks

# materialMixHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:146`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-material.ts#L146)

**Usage**

```ts
materialMixHooks(options?)
```

Create step hooks for custom live friction/restitution mixing callbacks and 2D normal-following tangent speeds, usable directly with `step()` and `stepContinuous()` in 2D and 3D worlds.

## Import

```ts
import { materialMixHooks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function materialMixHooks(options?: MaterialMixOptions): StepHooks
```

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxMixCallback`](BoxMixCallback.md) · [`BoxSurface`](BoxSurface.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`MaterialMixOptions`](MaterialMixOptions.md) · [`withMaterialMix`](withMaterialMix.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L146`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-material.ts#L146)

<!-- END GENERATED -->
