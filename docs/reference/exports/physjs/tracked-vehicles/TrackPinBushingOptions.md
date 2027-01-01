[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackPinBushingOptions

# TrackPinBushingOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:128`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L128)

**Usage**

```ts
interface TrackPinBushingOptions
```

Spring and damper coefficients of each track hinge, excluding free pitch.

## Import

```ts
import type { TrackPinBushingOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackPinBushingOptions
```

## Public Members

<a id="member-integration"></a>
- `readonly integration?: "implicit" | "linearized"` — Default backward Euler. Linearized retains the entering viscous load.
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Isotropic translation stiffness (N/m).
<a id="member-damping"></a>
- `readonly damping?: number` — Viscous coefficient in each translation direction (N s/m). Default zero.
<a id="member-tiltstiffness"></a>
- `readonly tiltStiffness: number` — Resistance to pin axis misalignment (N m/rad).
<a id="member-tiltdamping"></a>
- `readonly tiltDamping?: number` — Viscous coefficient about each transverse axis (N m s/rad). Default zero.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L128`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L128)

<!-- END GENERATED -->
