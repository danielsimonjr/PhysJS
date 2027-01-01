[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackPinState

# TrackPinState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:252`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L252)

**Usage**

```ts
interface TrackPinState
```

State of a joint between track links.

## Import

```ts
import type { TrackPinState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackPinState
```

## Public Members

<a id="member-connected"></a>
- `readonly connected: boolean` — *Unverified: no doc comment*
<a id="member-gap"></a>
- `readonly gap: number` — Current distance in metres between the two pin centres.
<a id="member-tension"></a>
- `readonly tension?: number` — Signed pull on the preceding link along its local −Z, in N (double-pin and band).
<a id="member-bushing"></a>
- `readonly bushing?: { readonly integration: 'implicit' | 'linearized'; readonly force: readonly number[]; readonly torque: readonly number[]; readonly displacement: readonly number[]; readonly velocity: readonly number[]; readonly tilt: number; readonly tiltSpeed: number; readonly elasticEnergy: number; readonly dampingPower: number; }` — Current deformation and loss of a connected compliant bearing.
<a id="member-bending"></a>
- `readonly bending?: { readonly integration: 'implicit' | 'sampled'; readonly deflection: number; readonly speed: number; readonly torque: number; readonly elasticEnergy: number; readonly dampingPower: number; }` — Live bending state for a connected torsion pin.
<a id="member-force"></a>
- `readonly force: readonly number[]` — Previous step's reaction on the next link in world coordinates (N, N m).
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — *Unverified: no doc comment*

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L252`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L252)

<!-- END GENERATED -->
