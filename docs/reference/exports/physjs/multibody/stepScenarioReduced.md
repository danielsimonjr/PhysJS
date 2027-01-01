[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepScenarioReduced

# stepScenarioReduced

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scenario.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scenario.ts#L150)

**Usage**

```ts
stepScenarioReduced(scene, dt, options)
```

Advance all named mechanisms and their common world exactly once.

## Import

```ts
import { stepScenarioReduced } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepScenarioReduced(scene: LoadedScenario, dt: number, options?: ScenarioReducedStepOptions): MultibodySceneContact[]
```

## See Also

[`LoadedReduced`](LoadedReduced.md) · [`ScenarioReduced`](ScenarioReduced.md) · [`ScenarioReducedStepOptions`](ScenarioReducedStepOptions.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`createMultibody`](createMultibody.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scenario.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/multibody/scenario.ts#L150)

<!-- END GENERATED -->
