[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / ArticulatedTrackSoilReaction

# ArticulatedTrackSoilReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:1523`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/articulated-track.ts#L1523)

**Usage**

```ts
interface ArticulatedTrackSoilReaction
```

Soil reaction on an articulated track.

## Import

```ts
import type { ArticulatedTrackSoilReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ArticulatedTrackSoilReaction
```

## Public Members

<a id="member-shoes"></a>
- `readonly shoes: readonly SoilContact[]` — Contact per shoe, in the same order as track.shoes.
<a id="member-web"></a>
- `readonly web?: readonly SoilContact[]` — Band web reactions in the same order as track.band.segments.
<a id="member-force"></a>
- `readonly force: readonly number[]` — Total world-space soil force on the belt in N.
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — Total world-space moment about the chassis origin in N m.
<a id="member-area"></a>
- `readonly area: number` — Projected active area in m².

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md) · [`DoublePinTrackOptions`](DoublePinTrackOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L1523`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/articulated-track.ts#L1523)

<!-- END GENERATED -->
