[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleLeafAxleOptions

# VehicleLeafAxleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-leaf.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-leaf.ts#L25)

**Usage**

```ts
interface VehicleLeafAxleOptions
```

Ideal leaf guidance with two axial spring-dampers.

## Import

```ts
import type { VehicleLeafAxleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleLeafAxleOptions
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass and principal moments of the tube alone in initial chassis axes, kg and kg m².
<a id="member-inertia"></a>
- `readonly inertia: Vec` — *Unverified: no doc comment*
<a id="member-springtrack"></a>
- `readonly springTrack: number` — Lateral distance between the two spring lines, m, at most the wheel track.
<a id="member-restlength"></a>
- `readonly restLength?: number` — Rear spring free length, stiffness and damping in SI units. Default to vehicle values.
<a id="member-stiffness"></a>
- `readonly stiffness?: number` — *Unverified: no doc comment*
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-stops"></a>
- `readonly stops?: Readonly<Partial<Record<"bump" | "rebound", { readonly length: number; readonly curve: readonly (readonly number[])[]; }>>>` — Bump and rebound buffers on the spring lines.

## See Also

[`VehicleLeafAxle`](VehicleLeafAxle.md) · [`VehicleLeafAxleState`](VehicleLeafAxleState.md) · [`advancePowertrain`](advancePowertrain.md) · [`applyVehicle`](applyVehicle.md) · [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) · [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-leaf.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/vehicle-leaf.ts#L25)

<!-- END GENERATED -->
