[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / hydraulicHoseProperties

# hydraulicHoseProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-hose.ts#L62)

**Usage**

```ts
hydraulicHoseProperties(o)
```

Characteristic speed in m/s, impedance in Pa s/m³, one-way time in s, section compliance in m³/Pa, inertance in Pa s²/m³ and resistance in Pa s/m³.

## Import

```ts
import { hydraulicHoseProperties } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hydraulicHoseProperties(o: HydraulicHoseOptions): { waveSpeed: number; impedance: number; transitTime: number; compliance: number; inertance: number; resistance: number; inletCompliance: number; }
```

## See Also

[`HydraulicHoseOptions`](HydraulicHoseOptions.md) · [`HydraulicHoseReport`](HydraulicHoseReport.md) · [`HydraulicHoseState`](HydraulicHoseState.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L62`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-hose.ts#L62)

<!-- END GENERATED -->
