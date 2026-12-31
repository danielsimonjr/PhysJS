[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / stepScenarioSoftBodies

# stepScenarioSoftBodies

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-scenario-step.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soft-scenario-step.ts#L36)

**Usage**

```ts
stepScenarioSoftBodies(scene, dt, options)
```

Step every named lattice and its joints. Promote separated material to independent owners after the solve, before returning to the caller.

## Import

```ts
import { stepScenarioSoftBodies } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepScenarioSoftBodies(scene: LoadedScenario, dt: number, options?: ScenarioSoftStepOptions): ScenarioSoftStepReport
```

## See Also

[`ScenarioSoftStepOptions`](ScenarioSoftStepOptions.md) · [`ScenarioSoftStepReport`](ScenarioSoftStepReport.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario-step.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soft-scenario-step.ts#L36)

<!-- END GENERATED -->
