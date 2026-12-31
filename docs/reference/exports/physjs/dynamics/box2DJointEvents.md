[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DJointEvents

# box2DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/box-planar.ts#L131)

**Usage**

```ts
box2DJointEvents(world, thresholds)
```

Read the most recent ordered step without consuming the reports. Pass a per-joint subscription map, or omit it to see all solved joints.

## Import

```ts
import { box2DJointEvents } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function box2DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box2DJointThreshold>): Box2DJointEvent[]
```

## See Also

[`box2DContactHooks`](box2DContactHooks.md) · [`Box2DContactOptions`](Box2DContactOptions.md) · [`Box2DJointEvent`](Box2DJointEvent.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`box3DJointEvents`](box3DJointEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/dynamics/box-planar.ts#L131)

<!-- END GENERATED -->
