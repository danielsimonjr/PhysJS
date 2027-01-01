[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DJointEvents

# box2DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:142`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L142)

**Usage**

```ts
box2DJointEvents(world, thresholds)
```

Read the most recent ordered step without consuming the reports. Pass a per-joint subscription map, or omit it to see all solved joints.

## Import

```ts
import { box2DJointEvents } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function box2DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box2DJointThreshold>): Box2DJointEvent[]
```

## See Also

[`box2DContactHooks`](box2DContactHooks.md) · [`Box2DContactOptions`](Box2DContactOptions.md) · [`Box2DJointEvent`](Box2DJointEvent.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`box3DJointEvents`](box3DJointEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L142`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/box-planar.ts#L142)

<!-- END GENERATED -->
