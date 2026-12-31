[PhysJS Reference](../../index.md) / [Scenarios](index.md) / LoadedController

# LoadedController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:233`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L233)

**Usage**

```ts
type LoadedController
```

Runtime state is separate from the initial document. Advance explicitly before stepping the world.

## Import

```ts
import type { LoadedController } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type LoadedController =
  | { readonly type: 'rayVehicle'; readonly vehicle: RayVehicle }
  | { readonly type: 'wheeled'; readonly vehicle: Vehicle }
  | { readonly type: 'tracked'; readonly vehicle: TrackedVehicle; readonly soil?: Soil };
```

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedHydraulic`](LoadedHydraulic.md) · [`LoadedScenario`](LoadedScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L233`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L233)

<!-- END GENERATED -->
