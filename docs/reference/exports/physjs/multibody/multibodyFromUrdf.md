[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyFromUrdf

# multibodyFromUrdf

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/integration.ts#L20)

**Usage**

```ts
multibodyFromUrdf(robot)
```

Build from the imported home pose, independent of the current state of the URDF world.

## Import

```ts
import { multibodyFromUrdf } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyFromUrdf(robot: UrdfRobot): Multibody
```

## See Also

[`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) · [`multibodyContactFeedback`](multibodyContactFeedback.md) · [`setMultibodyTargets`](setMultibodyTargets.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/integration.ts#L20)

<!-- END GENERATED -->
