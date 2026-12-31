[PhysJS Reference](../../index.md) / [Vehicles](index.md) / PowertrainTelemetry

# PowertrainTelemetry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:97`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-powertrain.ts#L97)

**Usage**

```ts
interface PowertrainTelemetry
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { PowertrainTelemetry } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PowertrainTelemetry
```

## Public Members

<a id="member-gear"></a>
- `readonly gear: number` — *Unverified: no doc comment*
<a id="member-shifted"></a>
- `readonly shifted: boolean` — *Unverified: no doc comment*
<a id="member-cvt"></a>
- `readonly cvt?: CVTState` — Present only for a continuously variable transmission.
<a id="member-ratio"></a>
- `readonly ratio: number` — *Unverified: no doc comment*
<a id="member-engagement"></a>
- `readonly engagement: number` — Effective clutch fraction this step, including timed interruptions.
<a id="member-rpm"></a>
- `readonly rpm: number` — Map sample rpm (actual rpm with maxPower) and engine torque in N m.
<a id="member-enginetorque"></a>
- `readonly engineTorque: number` — *Unverified: no doc comment*
<a id="member-inputtorque"></a>
- `readonly inputTorque: number` — Torque reaching the gearbox input and signed output torque after reduction, N m.
<a id="member-outputtorque"></a>
- `readonly outputTorque: number` — *Unverified: no doc comment*
<a id="member-slipwork"></a>
- `readonly slipWork: number` — Slip work converted to heat during this step only, J.
<a id="member-gearloss"></a>
- `readonly gearLoss?: number` — Physical mode only. Gear losses during the free clutch impulse in J.
<a id="member-state"></a>
- `readonly state: PowertrainState` — Detached update returned by previewPowertrain and recorded by advancePowertrain.

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L97`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-powertrain.ts#L97)

<!-- END GENERATED -->
