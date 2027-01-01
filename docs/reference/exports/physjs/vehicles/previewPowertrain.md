[PhysJS Reference](../../index.md) / [Vehicles](index.md) / previewPowertrain

# previewPowertrain

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/vehicle-powertrain.ts:332`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-powertrain.ts#L332)

**Usage**

```ts
previewPowertrain(p, input, dt)
```

Preview one synchronization with no mutation, including any clutch impulse.

## Import

```ts
import { previewPowertrain } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function previewPowertrain(p: MappedPowertrain, input: PowertrainInput, dt: number): PowertrainTelemetry
```

## See Also

[`advancePowertrain`](advancePowertrain.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`createMappedPowertrain`](createMappedPowertrain.md) · [`CVTPowertrainOptions`](CVTPowertrainOptions.md) · [`CVTRange`](CVTRange.md) · [`CVTState`](CVTState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-powertrain.ts#L332`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-powertrain.ts#L332)

<!-- END GENERATED -->
