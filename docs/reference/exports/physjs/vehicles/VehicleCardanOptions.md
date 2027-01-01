[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleCardanOptions

# VehicleCardanOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-cardan.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-cardan.ts#L24)

**Usage**

```ts
interface VehicleCardanOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleCardanOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleCardanOptions
```

## Public Members

<a id="member-bend"></a>
- `readonly bend: number` — Signed bend in radians about chassis X. Positive rises towards the driver.
<a id="member-lowerlength"></a>
- `readonly lowerLength: number` — Straight distance from the pinion to the lower cross, m.
<a id="member-output"></a>
- `readonly output: VehicleSteeringRotor` — Rotating lower shaft, with its center at the lower cross.
<a id="member-phase"></a>
- `readonly phase?: number` — Inclined shaft's lower journal rotation from +X about its signed axle, rad.
<a id="member-intermediate"></a>
- `readonly intermediate?: { readonly length: number; readonly rotor: VehicleSteeringRotor; readonly phaseOffset?: number; }` — Optional second joint. Handwheel and output are then parallel.

## See Also

[`VehicleCardan`](VehicleCardan.md) · [`VehicleCardanState`](VehicleCardanState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-cardan.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-cardan.ts#L24)

<!-- END GENERATED -->
