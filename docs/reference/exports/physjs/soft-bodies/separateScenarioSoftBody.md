[PhysJS Reference](../../index.md) / [Soft Bodies](index.md) / separateScenarioSoftBody

# separateScenarioSoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/soft-separation.ts:119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soft-separation.ts#L119)

**Usage**

```ts
separateScenarioSoftBody(scene, parent, names)
```

Assign names to every additional disconnected piece in descending mass order. The original name follows the heaviest piece.

## Import

```ts
import { separateScenarioSoftBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function separateScenarioSoftBody(scene: LoadedScenario, parent: string, names: readonly string[]): SoftPiece[]
```

## See Also

[`scenarioSoftOrigin`](scenarioSoftOrigin.md) · [`scenarioSoftPieces`](scenarioSoftPieces.md) · [`getScenarioSoftClusterMesh`](getScenarioSoftClusterMesh.md) · [`ScenarioClusterPiece`](ScenarioClusterPiece.md) · [`scenarioCollisionSkins`](scenarioCollisionSkins.md) · [`ScenarioSkinPiece`](ScenarioSkinPiece.md)

## Reference

- [Public API index](../../../API.md)
- [Soft Bodies category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/soft-separation.ts#L119`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/soft-separation.ts#L119)

<!-- END GENERATED -->
