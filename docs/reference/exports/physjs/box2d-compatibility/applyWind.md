[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / applyWind

# applyWind

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-wind.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-wind.ts#L56)

**Usage**

```ts
applyWind(world, handle, velocity, options)
```

Add projected pressure loads for the next step and return their world application points.

## Import

```ts
import { applyWind } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyWind(world: World, handle: ColliderHandle, velocity: NumericInput, options?: WindOptions): WindLoad[]
```

## See Also

[`WindLoad`](WindLoad.md) · [`WindOptions`](WindOptions.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-wind.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-wind.ts#L56)

<!-- END GENERATED -->
