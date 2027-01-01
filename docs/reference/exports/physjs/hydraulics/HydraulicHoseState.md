[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicHoseState

# HydraulicHoseState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-hose.ts:36`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-hose.ts#L36)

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

[`HydraulicHoseOptions`](HydraulicHoseOptions.md) · [`hydraulicHoseProperties`](hydraulicHoseProperties.md) · [`HydraulicHoseReport`](HydraulicHoseReport.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`darcyFrictionFactor`](darcyFrictionFactor.md) · [`effectiveBulkModulus`](effectiveBulkModulus.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-hose.ts#L36`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulic-hose.ts#L36)

<!-- END GENERATED -->
