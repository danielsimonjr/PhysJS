[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleStopState

# VehicleStopState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-stops.ts:11`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-stops.ts#L11)

**Usage**

```ts
interface VehicleStopState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleStopState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleStopState
```

## Public Members

<a id="member-engaged"></a>
- `readonly engaged: "bump" | "rebound" | "none"` — Engaged buffer at the current position.
<a id="member-depth"></a>
- `readonly depth: number` — Current penetration into the buffer (m).
<a id="member-force"></a>
- `readonly force: number` — Last applied force (N). Positive pushes the guides or shock eyes apart.
<a id="member-elasticforce"></a>
- `readonly elasticForce: number` — Signed force (N) and stored energy (J) evaluated at current depth.
<a id="member-elasticenergy"></a>
- `readonly elasticEnergy: number` — *Unverified: no doc comment*

## See Also

[`VehicleSuspensionStops`](VehicleSuspensionStops.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-stops.ts#L11`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/vehicle-stops.ts#L11)

<!-- END GENERATED -->
