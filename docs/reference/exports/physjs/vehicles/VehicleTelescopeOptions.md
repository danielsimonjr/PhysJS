[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleTelescopeOptions

# VehicleTelescopeOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-telescope.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-telescope.ts#L19)

**Usage**

```ts
interface VehicleTelescopeOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehicleTelescopeOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleTelescopeOptions
```

## Public Members

<a id="member-sleeve"></a>
- `readonly sleeve: VehicleSteeringRotor` — Additional rotating sleeve. Its centre is the last chassis bearing.
<a id="member-length"></a>
- `readonly length: number` — Initial centre separation from sleeve to handwheel (m), included in column.length.
<a id="member-limits"></a>
- `readonly limits: readonly number[]` — Strictly positive minimum and maximum separations (m).
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Axial spring and dashpot in N/m and N s/m.
<a id="member-damping"></a>
- `readonly damping: number` — *Unverified: no doc comment*
<a id="member-stops"></a>
- `readonly stops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — Optional compression and extension buffers before hard travel limits.

## See Also

[`VehicleTelescope`](VehicleTelescope.md) · [`VehicleTelescopeState`](VehicleTelescopeState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-telescope.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/vehicle-telescope.ts#L19)

<!-- END GENERATED -->
