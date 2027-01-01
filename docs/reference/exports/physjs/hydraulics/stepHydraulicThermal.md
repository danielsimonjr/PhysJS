[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicThermal

# stepHydraulicThermal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L293)

**Usage**

```ts
stepHydraulicThermal(state, options, heatPower, dt, viscosityUsed?)
```

Backward Euler update of lumped circuit oil temperature with exact discrete first-law conservation.

## Import

```ts
import { stepHydraulicThermal } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepHydraulicThermal(state: HydraulicThermalState, options: HydraulicThermalOptions, heatPower: number, dt: number, viscosityUsed?: number): { next: HydraulicThermalState; report: HydraulicThermalReport; }
```

## See Also

[`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L293`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L293)

<!-- END GENERATED -->
