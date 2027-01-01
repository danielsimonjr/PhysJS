[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / hydraulicResponse

# hydraulicResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:336`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulics.ts#L336)

**Usage**

```ts
hydraulicResponse(options, state, motion)
```

Instantaneous N, m³/s, Pa/s and normalized spool speed. Positive flows enter the piston chamber, leave the rod chamber and leave the third hose.

## Import

```ts
import { hydraulicResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hydraulicResponse(options: HydraulicOptions, state: HydraulicState, motion: HydraulicMotion): { cavitating: boolean[]; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }
```

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L336`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulics.ts#L336)

<!-- END GENERATED -->
