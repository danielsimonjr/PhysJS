[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / RoutedTrackOptions

# RoutedTrackOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/track-route.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-route.ts#L65)

**Usage**

```ts
type RoutedTrackOptions
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { RoutedTrackOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type RoutedTrackOptions = Omit<
  ArticulatedTrackOptions,
  'straightShoes' | 'roadWheels' | 'doublePin' | 'band' | 'bogie' | 'distanceIdler'
> & { readonly route: TrackRoute };
```

## See Also

[`TrackRoute`](TrackRoute.md) · [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`applyTrackDrive`](applyTrackDrive.md) · [`applyTrackedVehicle`](applyTrackedVehicle.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-route.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-route.ts#L65)

<!-- END GENERATED -->
