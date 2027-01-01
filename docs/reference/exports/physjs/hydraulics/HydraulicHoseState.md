[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicHoseState

# HydraulicHoseState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/hydraulic-hose.ts#L24)

**Usage**

```ts
interface HydraulicHoseState
```

Restart buffers ordered from metering inlet to the delivery rail.

## Import

```ts
import type { HydraulicHoseState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicHoseState
```

## Public Members

<a id="member-pressures"></a>
- `readonly pressures: NumericInput` — Inlet followed by the interior pressures, Pa. Rail pressure is stored separately.
<a id="member-flows"></a>
- `readonly flows: NumericInput` — Flow in each section toward the rail in m³/s, signed.

## See Also

[`HydraulicHoseOptions`](HydraulicHoseOptions.md) · [`hydraulicHoseProperties`](hydraulicHoseProperties.md) · [`HydraulicHoseReport`](HydraulicHoseReport.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/hydraulic-hose.ts#L24)

<!-- END GENERATED -->
