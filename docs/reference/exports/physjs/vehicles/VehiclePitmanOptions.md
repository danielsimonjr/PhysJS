[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehiclePitmanOptions

# VehiclePitmanOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-pitman.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-pitman.ts#L35)

**Usage**

```ts
interface VehiclePitmanOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { VehiclePitmanOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehiclePitmanOptions
```

## Public Members

<a id="member-lever"></a>
- `readonly lever: number` — Pivot to journal distance at both arms in m. Pivots lie forward of the link at assembly.
<a id="member-width"></a>
- `readonly width: number` — Transverse distance between parallel sector and idler axes, m.
<a id="member-side"></a>
- `readonly side?: "left" | "right"` — Side carrying the sector shaft and massive arm. Defaults to left.
<a id="member-mass"></a>
- `readonly mass: number` — Arm mass in kg and principal inertia at its midpoint in initial chassis axes, kg m².
<a id="member-inertia"></a>
- `readonly inertia: Vec` — *Unverified: no doc comment*

## See Also

[`VehiclePitman`](VehiclePitman.md) · [`VehiclePitmanState`](VehiclePitmanState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-pitman.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/vehicle-pitman.ts#L35)

<!-- END GENERATED -->
