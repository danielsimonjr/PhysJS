[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleColumnOptions

# VehicleColumnOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-column.ts:47`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-column.ts#L47)

**Usage**

```ts
interface VehicleColumnOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleColumnOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleColumnOptions
```

## Public Members

<a id="member-length"></a>
- `readonly length: number` — Shaft path length from the pinion to the handwheel, in m.
<a id="member-offset"></a>
- `readonly offset?: number` — Signed chassis X station in metres. Default zero.
<a id="member-pinion"></a>
- `readonly pinion: VehicleSteeringRotor` — *Unverified: no doc comment*
<a id="member-handwheel"></a>
- `readonly handwheel: VehicleSteeringRotor` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Torsion bar stiffness in N m/rad and damping in N m s/rad.
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-cardan"></a>
- `readonly cardan?: VehicleCardanOptions` — One inclined shaft or two phased Cardan joints. Default coaxial column.
<a id="member-telescope"></a>
- `readonly telescope?: VehicleTelescopeOptions` — Optional handwheel sliding along the last section of the column.
<a id="member-backlash"></a>
- `readonly backlash?: number` — Rack clearance on each side of the nominal tooth position in metres. Default zero.
<a id="member-assist"></a>
- `readonly assist?: { readonly gain: number; readonly fadeSpeed: number; readonly maxTorque: number; readonly speed: number; }` — Optional electric assist at the pinion. Sampled on each steering command.

## See Also

[`VehicleColumnState`](VehicleColumnState.md) · [`VehicleSteeringColumn`](VehicleSteeringColumn.md) · [`VehicleSteeringRotor`](VehicleSteeringRotor.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-column.ts#L47`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/vehicle-column.ts#L47)

<!-- END GENERATED -->
