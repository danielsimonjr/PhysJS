[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicHoseReport

# HydraulicHoseReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-hose.ts#L43)

**Usage**

```ts
interface HydraulicHoseReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HydraulicHoseReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicHoseReport
```

## Public Members

<a id="member-inletpressure"></a>
- `inletPressure: number` — Pressure after inlet metering, Pa.
<a id="member-inletflow"></a>
- `inletFlow: number` — Signed flow in the first and last sections, m³/s.
<a id="member-outletflow"></a>
- `outletFlow: number` — *Unverified: no doc comment*
<a id="member-inletmachineflow"></a>
- `inletMachineFlow: number` — Net machine flows at the two ends, positive into the fluid in m³/s.
<a id="member-railmachineflow"></a>
- `railMachineFlow: number` — *Unverified: no doc comment*
<a id="member-storedenergy"></a>
- `storedEnergy: number` — Final kinetic and tank-referenced compression energy in J, including both terminal volumes.
<a id="member-losspower"></a>
- `lossPower: number` — Viscous dissipation at the final flow rates, W.
<a id="member-numericalloss"></a>
- `numericalLoss: number` — Backward Euler dissipation over this step in J, excluding external devices.

## See Also

[`HydraulicHoseOptions`](HydraulicHoseOptions.md) · [`hydraulicHoseProperties`](hydraulicHoseProperties.md) · [`HydraulicHoseState`](HydraulicHoseState.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/hydraulic-hose.ts#L43)

<!-- END GENERATED -->
