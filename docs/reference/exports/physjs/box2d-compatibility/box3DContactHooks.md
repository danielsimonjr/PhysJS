[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / box3DContactHooks

# box3DContactHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-patch.ts:1297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-patch.ts#L1297)

**Usage**

```ts
box3DContactHooks(world, options)
```

Create step hooks for Box3D-style hull and terrain contact patches. Rebuild after adding or removing mesh members. Vertex edits preserve membership.

## Import

```ts
import { box3DContactHooks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function box3DContactHooks(world: World, options?: Box3DContactOptions): StepHooks
```

## See Also

[`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`applyWind`](applyWind.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md) · [`BoxBodyFrame`](BoxBodyFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-patch.ts#L1297`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-patch.ts#L1297)

<!-- END GENERATED -->
