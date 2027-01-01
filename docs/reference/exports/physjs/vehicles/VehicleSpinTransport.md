[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSpinTransport

# VehicleSpinTransport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-spin.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-spin.ts#L19)

**Usage**

```ts
interface VehicleSpinTransport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleSpinTransport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSpinTransport
```

## Public Members

<a id="member-wheels"></a>
- `readonly wheels: readonly VehicleSpinReaction[]` — *Unverified: no doc comment*
<a id="member-drive"></a>
- `readonly drive: VehicleSpinReaction` — Combined reaction of the transverse drive rotors on the chassis.
<a id="member-longitudinal"></a>
- `readonly longitudinal?: VehicleSpinReaction` — Longitudinal crank, turbine, input and branch shafts where fitted.
<a id="member-angularmomentum"></a>
- `readonly angularMomentum: Vec` — Sum of the four wheel and drive rotor vectors.
<a id="member-transporttorque"></a>
- `readonly transportTorque: Vec` — *Unverified: no doc comment*

## See Also

[`VehicleSpinReaction`](VehicleSpinReaction.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`AxleHalfShafts`](AxleHalfShafts.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-spin.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-spin.ts#L19)

<!-- END GENERATED -->
