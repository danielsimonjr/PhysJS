[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleRockerBogieLinkOptions

# VehicleRockerBogieLinkOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-rocker-bogie.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-rocker-bogie.ts#L24)

**Usage**

```ts
interface VehicleRockerBogieLinkOptions
```

Configuration of one rocker or bogie link arm (mirrored symmetrically across ±X).

## Import

```ts
import type { VehicleRockerBogieLinkOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleRockerBogieLinkOptions
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass of one side arm (left or right), kg.
<a id="member-inertia"></a>
- `readonly inertia: readonly number[]` — Principal moments of inertia of one arm in chassis axes, kg m².
<a id="member-pivot"></a>
- `readonly pivot: readonly number[]` — Hinge pivot [up, forward] relative to chassis origin (Y, Z), m.
<a id="member-pivotx"></a>
- `readonly pivotX?: number` — Optional lateral half-span for the hinge pivot, m. Defaults to mean wheel half-track.
<a id="member-center"></a>
- `readonly center?: readonly number[]` — Optional arm center of mass [up, forward] in chassis axes, m. Defaults to pivot.
<a id="member-limits"></a>
- `readonly limits?: readonly number[]` — Optional hinge travel limits [min, max] in rad relative to assembly pose.
<a id="member-damping"></a>
- `readonly damping?: number` — Optional passive viscous hinge damping, N m s/rad. Defaults to 0.

## See Also

[`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) · [`VehicleRockerBogie`](VehicleRockerBogie.md) · [`VehicleRockerBogieOptions`](VehicleRockerBogieOptions.md) · [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) · [`VehicleRockerBogieSideState`](VehicleRockerBogieSideState.md) · [`VehicleRockerBogieState`](VehicleRockerBogieState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-rocker-bogie.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-rocker-bogie.ts#L24)

<!-- END GENERATED -->
