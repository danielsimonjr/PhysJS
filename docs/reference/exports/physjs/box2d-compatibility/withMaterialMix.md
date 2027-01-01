[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / withMaterialMix

# withMaterialMix

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-material.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-material.ts#L63)

**Usage**

```ts
withMaterialMix(base, options?)
```

Attach custom live material mixing callbacks and/or 2D normal-following tangent speeds to existing step hooks (such as `box2DContactHooks` or `preSolve`). Explicit `preSolve` overrides always take precedence over callback values.

## Import

```ts
import { withMaterialMix } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function withMaterialMix(base: StepHooks | undefined, options?: MaterialMixOptions): StepHooks
```

## See Also

[`BoxMaterialEdit`](BoxMaterialEdit.md) · [`BoxMixCallback`](BoxMixCallback.md) · [`BoxSurface`](BoxSurface.md) · [`MaterialMixCallback`](MaterialMixCallback.md) · [`materialMixHooks`](materialMixHooks.md) · [`MaterialMixOptions`](MaterialMixOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-material.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/box-material.ts#L63)

<!-- END GENERATED -->
