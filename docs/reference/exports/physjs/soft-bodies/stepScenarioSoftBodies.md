[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / stepScenarioSoftBodies

# stepScenarioSoftBodies

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-scenario-step.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario-step.ts#L36)

**Usage**

```ts
stepScenarioSoftBodies(scene, dt, options)
```

Step every named lattice and its joints. Promote separated material to independent owners after the solve, before returning to the caller.

## Import

```ts
import { stepScenarioSoftBodies } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepScenarioSoftBodies(scene: LoadedScenario, dt: number, options?: ScenarioSoftStepOptions): ScenarioSoftStepReport
```

## See Also

[`ScenarioSoftStepOptions`](ScenarioSoftStepOptions.md) · [`ScenarioSoftStepReport`](ScenarioSoftStepReport.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-scenario-step.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/soft-scenario-step.ts#L36)

<!-- END GENERATED -->
