[PhysJS Reference](../../index.md) / [Scenarios](index.md) / ScenarioController

# ScenarioController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:221`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario.ts#L221)

**Usage**

```ts
type ScenarioController
```

Controller configuration stored in a scenario.

## Import

```ts
import type { ScenarioController } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
type ScenarioController = ChassisBinding &
  (
    | { readonly type: 'rayVehicle'; readonly options: RayVehicleOptions }
    | { readonly type: 'wheeled'; readonly options: VehicleOptions }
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
- Source [`functions/src/scenario.ts#L221`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/scenario.ts#L221)

<!-- END GENERATED -->
