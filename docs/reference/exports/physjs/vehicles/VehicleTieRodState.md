[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTieRodState

# VehicleTieRodState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-steering.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-steering.ts#L91)

**Usage**

```ts
interface VehicleTieRodState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTieRodState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTieRodState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Wheel heading relative to the chassis, positive towards +X, rad.
<a id="member-speed"></a>
- `readonly speed: number` — Relative angular velocity projected on the moving kingpin, rad/s.
<a id="member-inner"></a>
- `readonly inner: readonly number[]` — Current rod endpoints and kingpin point in world metres, and unit axis.
<a id="member-outer"></a>
- `readonly outer: readonly number[]` — *Unverified: no doc comment*
<a id="member-pivot"></a>
- `readonly pivot: readonly number[]` — *Unverified: no doc comment*
<a id="member-axis"></a>
- `readonly axis: readonly number[]` — *Unverified: no doc comment*
<a id="member-error"></a>
- `readonly error: number` — Current length minus imposed length in m.
<a id="member-force"></a>
- `readonly force: readonly number[]` — World force on the upright in N and its moment around the kingpin in N m.
<a id="member-torque"></a>
- `readonly torque: number` — *Unverified: no doc comment*

## See Also

[`VehicleSteeringOptions`](VehicleSteeringOptions.md) · [`VehicleSteeringRack`](VehicleSteeringRack.md) · [`VehicleSteeringState`](VehicleSteeringState.md) · [`VehicleTieRod`](VehicleTieRod.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-steering.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-steering.ts#L91)

<!-- END GENERATED -->
