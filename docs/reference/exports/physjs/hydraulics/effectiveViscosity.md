[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / effectiveViscosity

# effectiveViscosity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:276`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-fluid.ts#L276)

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
- Source [`functions/src/hydraulic-fluid.ts#L276`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-fluid.ts#L276)

<!-- END GENERATED -->
