[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTreadStrip

# VehicleTreadStrip

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-tread.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-tread.ts#L20)

**Usage**

```ts
interface VehicleTreadStrip
```

Wrench from one loaded strip. All forces and moments include its width fraction.

## Import

```ts
import type { VehicleTreadStrip } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface VehicleTreadStrip
```

## Public Members

<a id="member-normalload"></a>
- `readonly normalLoad: number` — *Unverified: no doc comment*
<a id="member-friction"></a>
- `readonly friction: number` — Mixed tyre and road coefficient before road clamping.
<a id="member-force"></a>
- `readonly force: readonly number[]` — World force (N) and free couple (N m) applied over the strip's supports.
<a id="member-couple"></a>
- `readonly couple: readonly number[]` — *Unverified: no doc comment*
<a id="member-tire"></a>
- `readonly tire: TireForces` — *Unverified: no doc comment*
<a id="member-rollingtorque"></a>
- `readonly rollingTorque: number` — *Unverified: no doc comment*
<a id="member-index"></a>
- `readonly index: number` — Zero-based index from the negative toward the positive spin axis.
<a id="member-offset"></a>
- `readonly offset: number` — Signed distance from the wheel centre along the axle (m).
<a id="member-envelope"></a>
- `readonly envelope: TireEnvelopeContact` — *Unverified: no doc comment*

## See Also

[`VehicleTreadState`](VehicleTreadState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-tread.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/vehicle-tread.ts#L20)

<!-- END GENERATED -->
