[PhysJS Reference](../../index.md) / [Vehicles](index.md) / VehicleThreeLinkAxleOptions

# VehicleThreeLinkAxleOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-three-link.ts:43`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-three-link.ts#L43)

**Usage**

```ts
interface VehicleThreeLinkAxleOptions
```

Rear solid axle located by three inertial links, with two sprung seats.

## Import

```ts
import type { VehicleThreeLinkAxleOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface VehicleThreeLinkAxleOptions
```

## Public Members

<a id="member-linktrack"></a>
- `readonly linkTrack: number` — Full lateral spacing of lower links, in m.
<a id="member-triangle"></a>
- `readonly triangle: VehicleAxleLinkOptions` — Shared upper member with a transverse chassis hinge.
<a id="member-lower"></a>
- `readonly lower: VehicleAxleLinkOptions` — One lower member with a universal joint at the chassis. Mirrored on each side.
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

[`VehicleAxleLink`](VehicleAxleLink.md) · [`VehicleAxleLinkOptions`](VehicleAxleLinkOptions.md) · [`VehicleAxleLinkState`](VehicleAxleLinkState.md) · [`VehicleThreeLinkAxle`](VehicleThreeLinkAxle.md) · [`VehicleThreeLinkAxleState`](VehicleThreeLinkAxleState.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-three-link.ts#L43`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/vehicle-three-link.ts#L43)

<!-- END GENERATED -->
