[PhysJS Reference](../../index.md) / [Vehicles](index.md) / HalfShaftOptions

# HalfShaftOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-halfshaft.ts:8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-halfshaft.ts#L8)

**Usage**

```ts
interface HalfShaftOptions
```

Transverse half-shaft from a differential side gear to the existing wheel.

## Import

```ts
import type { HalfShaftOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HalfShaftOptions
```

## Public Members

<a id="member-inboardinertia"></a>
- `readonly inboardInertia: number` — Additional inertia at the inboard end, relative to the chassis, kg m².
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Torsional spring and optional viscous damping, N m/rad and N m s/rad.
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-brake"></a>
- `readonly brake?: "inboard" | "wheel"` — Attach the service brake to the wheel (default) or differential end.

## See Also

[`AxleHalfShafts`](AxleHalfShafts.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) · [`ConicalGearState`](ConicalGearState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-halfshaft.ts#L8`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-halfshaft.ts#L8)

<!-- END GENERATED -->
