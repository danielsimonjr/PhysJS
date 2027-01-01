[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTrailingArmOptions

# VehicleTrailingArmOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-trailing.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-trailing.ts#L20)

**Usage**

```ts
interface VehicleTrailingArmOptions
```

All points are offsets from the initial rear hub in metres, in [outboard, up, forward] order. Geometry is mirrored across the vehicle.

## Import

```ts
import type { VehicleTrailingArmOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTrailingArmOptions
```

## Public Members

<a id="member-inner"></a>
- `readonly inner: Vec` — Two chassis hardpoints defining the pivot line.
<a id="member-outer"></a>
- `readonly outer: Vec` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: Vec` — Arm centre of mass, mass (kg) and principal moments at the centre in initial chassis axes (kg m²).
<a id="member-mass"></a>
- `readonly mass: number` — *Unverified: no doc comment*
<a id="member-inertia"></a>
- `readonly inertia: Vec` — *Unverified: no doc comment*
<a id="member-shock"></a>
- `readonly shock: { readonly mount: Vec; readonly pickup: Vec; readonly restLength: number; readonly stiffness: number; readonly damping: number; readonly stops?: VehicleSuspensionStops; }` — Axial coilover between chassis mount and arm pickup.

## See Also

[`VehicleTrailingArm`](VehicleTrailingArm.md) · [`VehicleTrailingArmState`](VehicleTrailingArmState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-trailing.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/vehicle-trailing.ts#L20)

<!-- END GENERATED -->
