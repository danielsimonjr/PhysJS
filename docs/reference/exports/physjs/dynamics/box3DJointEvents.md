[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box3DJointEvents

# box3DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:155`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L155)

**Usage**

```ts
box3DJointEvents(world, thresholds, options)
```

Read per-joint loads before relaxation from the most recent ordered Box3D step.

## Import

```ts
import { box3DJointEvents } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function box3DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box3DJointThreshold>, options?: { nativeTorque?: boolean; }): Box3DJointEvent[]
```

## See Also

[`box2DContactHooks`](box2DContactHooks.md) · [`Box2DContactOptions`](Box2DContactOptions.md) · [`Box2DJointEvent`](Box2DJointEvent.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L155`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L155)

<!-- END GENERATED -->
