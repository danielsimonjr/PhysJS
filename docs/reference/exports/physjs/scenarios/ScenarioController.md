[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioController

# ScenarioController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:226`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/scenario.ts#L226)

**Usage**

```ts
type ScenarioController
```

Controller configuration stored in a scenario.

## Import

```ts
import type { ScenarioController } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ScenarioController = ChassisBinding &
  (
    | { readonly type: 'rayVehicle'; readonly options: RayVehicleOptions }
    | { readonly type: 'wheeled'; readonly options: VehicleOptions | MultiAxleVehicleOptions }
    | {
        readonly type: 'tracked';
        readonly options: TrackedVehicleOptions;
        readonly soil?: SoilOptions;
      }
  );
```

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L226`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/scenario.ts#L226)

<!-- END GENERATED -->
