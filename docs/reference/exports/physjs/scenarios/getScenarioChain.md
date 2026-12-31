[PhysJS Reference](../../index.md) / [Scenarios](index.md) / getScenarioChain

# getScenarioChain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:422`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L422)

**Usage**

```ts
getScenarioChain(scene, instance, id)
```

Resolve an instance-local chain ID, rejecting unknown or removed bindings.

## Import

```ts
import { getScenarioChain } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getScenarioChain(scene: LoadedScenario, instance: string, id: string): ChainHandle
```

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md) · [`LoadedScenario`](LoadedScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L422`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L422)

<!-- END GENERATED -->
