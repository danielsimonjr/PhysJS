[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackRoute

# TrackRoute

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-route.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-route.ts#L9)

**Usage**

```ts
interface TrackRoute
```

Coordinates are [Y,Z] in metres from the sprocket centre in chassis axes.

## Import

```ts
import type { TrackRoute } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackRoute
```

## Public Members

<a id="member-pins"></a>
- `readonly pins: readonly NumericInput[]` — Ordered hinge centres following the bottom run in −Z. Omit the duplicate closing point.
<a id="member-sphericalpin"></a>
- `readonly sphericalPin?: number` — Replace this outgoing hinge by a ball joint and the next by a universal. Both retain their anchors. Indices start at shoe zero and wrap around the belt.
<a id="member-filterwheels"></a>
- `readonly filterWheels?: boolean` — Ignore contacts among the roller proxies. Shoe, terrain and obstacle collisions remain live.
<a id="member-surfaces"></a>
- `readonly surfaces?: { readonly pads: readonly { readonly center: NumericInput; readonly size: NumericInput; }[]; readonly road: { readonly width: number; readonly separation: number; }; readonly idler: { readonly width: number; readonly separation: number; }; readonly restitution: number; }` — Optional compound tread, backing and guide surfaces on a pocket-driven belt. Dimensions in metres. Sets minimum friction and restitution mixing.
<a id="member-sprocket"></a>
- `readonly sprocket: { readonly radius: number; readonly phase?: number; readonly pockets?: { readonly orbit: number; readonly radius: number; readonly separation: number; readonly front: number; readonly rear: number; readonly rollerRadius: number; readonly friction: number; }; readonly mass: number; readonly inertia: NumericInput; }` — Cylinder radius, assembly phase about chassis X (rad), mass and principal moments.
<a id="member-idler"></a>
- `readonly idler: { readonly center: NumericInput; readonly radius: number; readonly mass: number; readonly inertia: NumericInput; }` — *Unverified: no doc comment*
<a id="member-road"></a>
- `readonly road: { readonly centers: readonly NumericInput[]; readonly radius: number; readonly inertia: NumericInput; }` — Wheel stations ordered from the drive to the idler. Each uses track.wheelMass.
<a id="member-shoeinertia"></a>
- `readonly shoeInertia: NumericInput` — Principal moments of a shoe about its centre, in its local axes (kg m²).

## See Also

[`RoutedTrackOptions`](RoutedTrackOptions.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-route.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/track-route.ts#L9)

<!-- END GENERATED -->
