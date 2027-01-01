[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackBogieState

# TrackBogieState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1385`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/articulated-track.ts#L1385)

**Usage**

```ts
interface TrackBogieState
```

Measured pivot motion and the last reaction on the beam.

## Import

```ts
import type { TrackBogieState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackBogieState
```

## Public Members

<a id="member-angle"></a>
- `angle: number` — Relative pitch about chassis +X (rad) and angular rate (rad/s).
<a id="member-speed"></a>
- `speed: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `force: number[]` — Total pivot force and couple in world components (N and N m).
<a id="member-torque"></a>
- `torque: number[]` — *Unverified: no doc comment*
<a id="member-suspension"></a>
- `readonly suspension?: { readonly travel: number; readonly speed: number; readonly preload: number; readonly springForce: number; readonly stopForce: number; readonly elasticEnergy: number; readonly dampingPower: number; }` — Common suspension along chassis −Y, in m, m/s, N, J and W.
<a id="member-torsion"></a>
- `readonly torsion?: { readonly preload: number; readonly springTorque: number; readonly stopTorque: number; readonly elasticEnergy: number; readonly dampingPower: number; }` — Pitch spring loads about chassis +X (N m), energy (J) and dissipation (W).

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1385`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/articulated-track.ts#L1385)

<!-- END GENERATED -->
