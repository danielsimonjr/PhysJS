[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackSuspensionState

# TrackSuspensionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1483`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1483)

**Usage**

```ts
interface TrackSuspensionState
```

Current suspension measurements for one track wheel.

## Import

```ts
import type { TrackSuspensionState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackSuspensionState
```

## Public Members

<a id="member-travel"></a>
- `readonly travel: number` — Relative displacement in m and speed in m/s along the outward axis.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-spinspeed"></a>
- `readonly spinSpeed: number` — Relative spin about the local mount +X in rad/s.
<a id="member-preload"></a>
- `readonly preload: number` — Spring force at zero travel and zero speed in N.
<a id="member-springforce"></a>
- `readonly springForce: number` — Last spring and stop forces on the wheel along the suspension direction in N.
<a id="member-stopforce"></a>
- `readonly stopForce: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: readonly number[]` — Total bearing force on the wheel in world axes, N.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1483`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/articulated-track.ts#L1483)

<!-- END GENERATED -->
