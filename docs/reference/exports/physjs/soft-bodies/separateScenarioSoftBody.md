[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / separateScenarioSoftBody

# separateScenarioSoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-separation.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soft-separation.ts#L119)

**Usage**

```ts
separateScenarioSoftBody(scene, parent, names)
```

Assign names to every additional disconnected piece in descending mass order. The original name follows the heaviest piece.

## Import

```ts
import { separateScenarioSoftBody } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function separateScenarioSoftBody(scene: LoadedScenario, parent: string, names: readonly string[]): SoftPiece[]
```

## See Also

[`scenarioSoftOrigin`](scenarioSoftOrigin.md) · [`scenarioSoftPieces`](scenarioSoftPieces.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-separation.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/soft-separation.ts#L119)

<!-- END GENERATED -->
