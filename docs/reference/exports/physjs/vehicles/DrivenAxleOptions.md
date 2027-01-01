[PhysJS Reference](../../index.md) / [Vehicles](index.md) / DrivenAxleOptions

# DrivenAxleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-driveline.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-driveline.ts#L32)

**Usage**

```ts
interface DrivenAxleOptions
```

One driven axle with an ideal final reduction and a symmetric differential.

## Import

```ts
import type { DrivenAxleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DrivenAxleOptions
```

## Public Members

<a id="member-ratio"></a>
- `readonly ratio: number` — Carrier speed divided by longitudinal propeller speed, strictly between zero and one.
<a id="member-carrierinertia"></a>
- `readonly carrierInertia: number` — Transverse differential box inertia, kg m².
<a id="member-shaftinertia"></a>
- `readonly shaftInertia?: number` — Longitudinal branch shaft inertia in kg m². Required only for all-wheel drive.
<a id="member-flex"></a>
- `readonly flex?: ShaftFlexOptions` — Optional flexible connection from the branch shaft to an added conical pinion.
<a id="member-halfshafts"></a>
- `readonly halfShafts?: AxleHalfShafts` — Optional independent left and right half-shafts from the side gears to the wheels.
<a id="member-lockingtorque"></a>
- `readonly lockingTorque?: number` — Maximum cross-axle clutch capacity in N m. Omit for an open axle.

## See Also

[`ConicalGearState`](ConicalGearState.md) · [`DifferentialLocks`](DifferentialLocks.md) · [`ShaftDrivelineInput`](ShaftDrivelineInput.md) · [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) · [`ShaftDrivelineResult`](ShaftDrivelineResult.md) · [`ShaftDrivelineStand`](ShaftDrivelineStand.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-driveline.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-driveline.ts#L32)

<!-- END GENERATED -->
