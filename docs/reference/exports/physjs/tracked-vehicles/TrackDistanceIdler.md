[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDistanceIdler

# TrackDistanceIdler

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-distance-idler.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/track-distance-idler.ts#L41)

**Usage**

```ts
interface TrackDistanceIdler
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDistanceIdler } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDistanceIdler
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-pivot"></a>
- `readonly pivot: JointHandle` — *Unverified: no doc comment*
<a id="member-tensioner"></a>
- `readonly tensioner: JointHandle` — *Unverified: no doc comment*
<a id="member-arm"></a>
- `readonly arm: TrackArm` — *Unverified: no doc comment*
<a id="member-wheel"></a>
- `readonly wheel: TrackWheel` — *Unverified: no doc comment*
<a id="member-range"></a>
- `readonly range: readonly [number, number]` — Stroke reachable over the entire road arm sweep, in metres.

## See Also

[`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`setTrackIdlerDistance`](setTrackIdlerDistance.md) · [`TrackDistanceIdlerOptions`](TrackDistanceIdlerOptions.md) · [`TrackDistanceIdlerState`](TrackDistanceIdlerState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-distance-idler.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/track-distance-idler.ts#L41)

<!-- END GENERATED -->
