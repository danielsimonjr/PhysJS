[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DContactHooks

# box2DContactHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:59`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L59)

**Usage**

```ts
box2DContactHooks(world, options)
```

Select one ordered compression sweep, integration, then ordered relaxation for contacts and the Box2D joint families in a planar world.

## Import

```ts
import { box2DContactHooks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function box2DContactHooks(world: World, options?: Box2DContactOptions): StepHooks
```

## See Also

[`Box2DContactOptions`](Box2DContactOptions.md) · [`Box2DJointEvent`](Box2DJointEvent.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`box3DJointEvents`](box3DJointEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L59`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L59)

<!-- END GENERATED -->
