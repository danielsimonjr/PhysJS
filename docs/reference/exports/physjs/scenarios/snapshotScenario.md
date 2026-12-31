[PhysJS Reference](../../index.md) / [Scenarios](index.md) / snapshotScenario

# snapshotScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario-snapshot.ts:417`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario-snapshot.ts#L417)

**Usage**

```ts
snapshotScenario(scene)
```

Record the initial document, world and every named controller in one binary envelope. The initial document and named body and chain bindings must remain intact.

## Import

```ts
import { snapshotScenario } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function snapshotScenario(scene: LoadedScenario): ArrayBuffer
```

## See Also

[`restoreScenario`](restoreScenario.md) · [`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario-snapshot.ts#L417`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario-snapshot.ts#L417)

<!-- END GENERATED -->
