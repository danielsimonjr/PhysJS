[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / effectiveViscosity

# effectiveViscosity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:276`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L276)

**Usage**

```ts
effectiveViscosity(nominalViscosity, temperature, options)
```

Temperature-dependent dynamic viscosity mu(T) = max(minViscosity, mu0 * exp(-beta * (T - Tref))).

## Import

```ts
import { effectiveViscosity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function effectiveViscosity(nominalViscosity: number, temperature: number, options: HydraulicThermalOptions): number
```

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L276`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-fluid.ts#L276)

<!-- END GENERATED -->
