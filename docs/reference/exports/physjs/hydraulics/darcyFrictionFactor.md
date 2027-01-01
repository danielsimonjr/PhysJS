[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / darcyFrictionFactor

# darcyFrictionFactor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-fluid.ts:159`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L159)

**Usage**

```ts
darcyFrictionFactor(reynolds, relativeRoughness?)
```

Darcy-Weisbach friction factor for pipe flow: exact Hagen-Poiseuille (64/Re) for Re <= 2300, Haaland explicit Colebrook-White approximation for Re >= 4000, and C1 Hermite transition in between.

## Import

```ts
import { darcyFrictionFactor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function darcyFrictionFactor(reynolds: number, relativeRoughness?: number): number
```

## See Also

[`effectiveBulkModulus`](effectiveBulkModulus.md) · [`effectiveViscosity`](effectiveViscosity.md) · [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) · [`HydraulicThermalOptions`](HydraulicThermalOptions.md) · [`HydraulicThermalReport`](HydraulicThermalReport.md) · [`HydraulicThermalState`](HydraulicThermalState.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-fluid.ts#L159`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulic-fluid.ts#L159)

<!-- END GENERATED -->
