[PhysJS Reference](../../index.md) / [Scenarios](index.md) / restoreScenario

# restoreScenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario-snapshot.ts:461`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario-snapshot.ts#L461)

**Usage**

```ts
restoreScenario(data)
```

Resume a trusted checkpoint into a fresh world and independent controller buffers.

## Import

```ts
import { restoreScenario } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function restoreScenario(data: ArrayBuffer | Uint8Array): LoadedScenario
```

## See Also

[`snapshotScenario`](snapshotScenario.md) · [`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario-snapshot.ts#L461`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario-snapshot.ts#L461)

<!-- END GENERATED -->
