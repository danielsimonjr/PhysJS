[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / getBoxBodyPose

# getBoxBodyPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-mass.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-mass.ts#L144)

**Usage**

```ts
getBoxBodyPose(world, body, frames)
```

Recover the native Box body origin and rotation for a live or restored world. Supply bodyFrames for the final world, or bodyFrameHistory.get(index) for a replay frame.

## Import

```ts
import { getBoxBodyPose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getBoxBodyPose(world: World, body: BodyHandle, frames: ReadonlyMap<BodyHandle, BoxBodyFrame>): { position: number[]; rotation: number[]; }
```

## See Also

[`BoxBodyFrame`](BoxBodyFrame.md) · [`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-mass.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-mass.ts#L144)

<!-- END GENERATED -->
