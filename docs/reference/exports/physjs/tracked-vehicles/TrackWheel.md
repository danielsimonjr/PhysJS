[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackWheel

# TrackWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/articulated-track.ts:199`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L199)

**Usage**

```ts
interface TrackWheel
```

Wheel that guides the articulated track.

## Import

```ts
import type { TrackWheel } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackWheel
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-axle"></a>
- `readonly axle: JointHandle` — A hinge for a rigid mount, or a wheel joint for a sprung mount.
<a id="member-radius"></a>
- `readonly radius: number` — Radius of the cylindrical roller surface (m), excluding teeth.

## See Also

[`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) · [`ArticulatedTrack`](ArticulatedTrack.md) · [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) · [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) · [`ArticulatedTrackState`](ArticulatedTrackState.md) · [`createArticulatedTrack`](createArticulatedTrack.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/articulated-track.ts#L199`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/articulated-track.ts#L199)

<!-- END GENERATED -->
