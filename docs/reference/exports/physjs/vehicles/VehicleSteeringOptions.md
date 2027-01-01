[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleSteeringOptions

# VehicleSteeringOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-steering.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-steering.ts#L48)

**Usage**

```ts
interface VehicleSteeringOptions
```

Front geometry measured in chassis axes at the initial suspension pose.

## Import

```ts
import type { VehicleSteeringOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleSteeringOptions
```

## Public Members

<a id="member-span"></a>
- `readonly span: number` — Distance between the rack eyes in m, with the centre on the chassis centreline.
<a id="member-mount"></a>
- `readonly mount: readonly number[]` — Rack eye [up,forward] from nominal hub height and front axle station, m.
<a id="member-arm"></a>
- `readonly arm: readonly number[]` — Outer tie-rod eye from the nominal hub [outboard,up,forward] in m.
<a id="member-kingpin"></a>
- `readonly kingpin?: readonly number[]` — Kingpin line [outboard,forward] from the nominal hub in m. Keep [0,0] with frontMacPherson.
<a id="member-toe"></a>
- `readonly toe?: number` — Assembly toe-in in radians per front wheel. Default zero.
<a id="member-column"></a>
- `readonly column?: VehicleColumnOptions` — Optional inertial handwheel, torsion bar, pinion and electric assist.
<a id="member-pitman"></a>
- `readonly pitman?: VehiclePitmanOptions` — Replace the translating rack with a centre link, sector arm and idler.
<a id="member-pinionradius"></a>
- `readonly pinionRadius: number` — Pitch radius in m. Used for rack-to-pinion conversion with or without a column.
<a id="member-mass"></a>
- `readonly mass: number` — Rack mass (kg) and principal moments (kg m²) in chassis axes.
<a id="member-inertia"></a>
- `readonly inertia: readonly number[]` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Position servo stiffness (N/m), damping (N s/m) and force limit (N).
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-maxforce"></a>
- `readonly maxForce: number` — *Unverified: no doc comment*

## See Also

[`VehicleSteeringRack`](VehicleSteeringRack.md) · [`VehicleSteeringState`](VehicleSteeringState.md) · [`VehicleTieRod`](VehicleTieRod.md) · [`VehicleTieRodState`](VehicleTieRodState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-steering.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-steering.ts#L48)

<!-- END GENERATED -->
