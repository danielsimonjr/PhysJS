[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleMacPhersonOptions

# VehicleMacPhersonOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-macpherson.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-macpherson.ts#L33)

**Usage**

```ts
interface VehicleMacPhersonOptions
```

All points are [outboard, up, forward] in metres from the assembled hub. Inertias are principal moments in initial chassis axes at the specified body centres.

## Import

```ts
import type { VehicleMacPhersonOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleMacPhersonOptions
```

## Public Members

<a id="member-lower"></a>
- `readonly lower: { readonly front: Vec; readonly back: Vec; readonly ball: Vec; readonly mass: number; readonly inertia: Vec; }` — Front and back chassis bearing centres and the outer ball. The arm centre is halfway from the bearing midpoint to the ball.
<a id="member-mount"></a>
- `readonly mount: Vec` — Chassis top mount and upright spring seat define the telescoping axis.
<a id="member-seat"></a>
- `readonly seat: Vec` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: number` — Moving sleeve mass in kg and inertia in kg m² at the assembled midpoint.
<a id="member-inertia"></a>
- `readonly inertia: Vec` — *Unverified: no doc comment*
<a id="member-restlength"></a>
- `readonly restLength?: number` — Optional spring and damper overrides. Default to vehicle settings.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-stops"></a>
- `readonly stops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — *Unverified: no doc comment*

## See Also

[`VehicleMacPherson`](VehicleMacPherson.md) · [`VehicleMacPhersonState`](VehicleMacPhersonState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-macpherson.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-macpherson.ts#L33)

<!-- END GENERATED -->
