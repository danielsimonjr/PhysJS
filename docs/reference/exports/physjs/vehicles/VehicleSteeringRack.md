[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSteeringRack

# VehicleSteeringRack

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-steering.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-steering.ts#L74)

**Usage**

```ts
interface VehicleSteeringRack
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleSteeringRack } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSteeringRack
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — Translating rack or swinging centre link.
<a id="member-joint"></a>
- `readonly joint: JointHandle` — Prismatic rack guide or rotary Pitman pivot.
<a id="member-pitman"></a>
- `readonly pitman?: VehiclePitman` — *Unverified: no doc comment*
<a id="member-travel"></a>
- `readonly travel: number` — Signed rack displacement or Pitman arc length for steering input +1, in m.
<a id="member-column"></a>
- `readonly column?: VehicleSteeringColumn` — *Unverified: no doc comment*

## See Also

[`VehicleSteeringOptions`](VehicleSteeringOptions.md) · [`VehicleSteeringState`](VehicleSteeringState.md) · [`VehicleTieRod`](VehicleTieRod.md) · [`VehicleTieRodState`](VehicleTieRodState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-steering.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/vehicle-steering.ts#L74)

<!-- END GENERATED -->
