[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackBogieOptions

# TrackBogieOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:87`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/articulated-track.ts#L87)

**Usage**

```ts
interface TrackBogieOptions
```

A walking beam connects two consecutive road wheels to a shared chassis pivot.

## Import

```ts
import type { TrackBogieOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackBogieOptions
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass of one beam in kg, excluding its two wheels.
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — Principal moments about the pivot in the initial chassis frame, kg m².
<a id="member-pivotoffset"></a>
- `readonly pivotOffset?: number` — Pivot position forward of the midpoint between wheel centres in m. Default zero.
<a id="member-suspension"></a>
- `readonly suspension?: TrackSuspension` — Common suspension of the beam along chassis −Y. Default fixed pivot height.
<a id="member-torsion"></a>
- `readonly torsion?: { readonly stiffness: number; readonly damping?: number; readonly preload?: number; }` — Optional torsion spring between beam and chassis.
<a id="member-limits"></a>
- `readonly limits: NumericInput` — Rear-up rotation about +X, radians. Must include zero and stay within ±π/2.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L87`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/articulated-track.ts#L87)

<!-- END GENERATED -->
