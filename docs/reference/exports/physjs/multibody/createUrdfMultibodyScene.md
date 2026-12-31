[PhysJS Reference](../../index.md) / [Multibody](index.md) / createUrdfMultibodyScene

# createUrdfMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/integration.ts#L81)

**Usage**

```ts
createUrdfMultibodyScene(robot)
```

Use the URDF collision geometry in a fresh world without duplicating the joints.

## Import

```ts
import { createUrdfMultibodyScene } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function createUrdfMultibodyScene(robot: UrdfRobot): { multibody: Multibody; world: World; bodies: Map<string, BodyHandle>; root: BodyHandle; }
```

## See Also

[`multibodyContactFeedback`](multibodyContactFeedback.md) · [`multibodyFromUrdf`](multibodyFromUrdf.md) · [`setMultibodyTargets`](setMultibodyTargets.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/multibody/integration.ts#L81)

<!-- END GENERATED -->
