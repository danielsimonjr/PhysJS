[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / effectiveBulkModulus

# effectiveBulkModulus

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:123`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L123)

**Usage**

```ts
effectiveBulkModulus(pressure, liquidBulk, cavitation)
```

Effective bulk modulus of hydraulic oil with entrained air and vapor cavitation (Cho-Merritt mixture law with a smooth C1 transition from the vapor modulus above vaporPressure).

## Import

```ts
import { effectiveBulkModulus } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function effectiveBulkModulus(pressure: number, liquidBulk: number, cavitation: HydraulicCavitationOptions): number
```

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L123`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L123)

<!-- END GENERATED -->
