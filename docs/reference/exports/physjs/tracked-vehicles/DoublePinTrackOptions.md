[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / DoublePinTrackOptions

# DoublePinTrackOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/articulated-track.ts#L110)

**Usage**

```ts
interface DoublePinTrackOptions
```

Double-pin track with a spanning connector or two independent outboard links.

## Import

```ts
import type { DoublePinTrackOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DoublePinTrackOptions
```

## Public Members

<a id="member-length"></a>
- `readonly length: number` — Distance along the connector between its two hinges (m), less than one pitch.
<a id="member-spacing"></a>
- `readonly spacing: number` — Lateral centre distance between the two outboard pin rows (m).
<a id="member-radius"></a>
- `readonly radius: number` — Radius of the rounded engagement surfaces on each pin end (m).
<a id="member-connectorcount"></a>
- `readonly connectorCount?: number` — Connector bodies per pitch. Choose 1 for a spanning bar (default) or 2 for separate sides.
<a id="member-mass"></a>
- `readonly mass: number` — Mass of each connector body (kg).
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — Principal moments of each connector body in local XYZ order (kg m²).
<a id="member-shoeinertia"></a>
- `readonly shoeInertia?: NumericInput` — Optional moments of one shoe (kg m²). Defaults to the uniform tread box.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/articulated-track.ts#L110)

<!-- END GENERATED -->
