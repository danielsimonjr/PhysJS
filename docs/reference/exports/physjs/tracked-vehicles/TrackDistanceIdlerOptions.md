[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDistanceIdlerOptions

# TrackDistanceIdlerOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-distance-idler.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-distance-idler.ts#L20)

**Usage**

```ts
interface TrackDistanceIdlerOptions
```

All assembly offsets including the road arm eye refer to the original idler hub in chassis XYZ (m).

## Import

```ts
import type { TrackDistanceIdlerOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDistanceIdlerOptions
```

## Public Members

<a id="member-pivot"></a>
- `readonly pivot: NumericInput` — *Unverified: no doc comment*
<a id="member-center"></a>
- `readonly center: NumericInput` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits: NumericInput` — Lower and upper pitch stops from the assembly orientation, rad.
<a id="member-mass"></a>
- `readonly mass: number` — Carrier and wheel masses and principal inertias, kg and kg m².
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — *Unverified: no doc comment*
<a id="member-wheelmass"></a>
- `readonly wheelMass?: number` — *Unverified: no doc comment*
<a id="member-wheelinertia"></a>
- `readonly wheelInertia?: NumericInput` — *Unverified: no doc comment*
<a id="member-tensioner"></a>
- `readonly tensioner: { readonly arm: NumericInput; readonly carrier: NumericInput; readonly distance?: number; readonly duration?: number; }` — The actuator joins the last road arm to the idler carrier. Omit both distance and duration to lock the rod at its assembled length.

## See Also

[`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`setTrackIdlerDistance`](setTrackIdlerDistance.md) · [`TrackDistanceIdler`](TrackDistanceIdler.md) · [`TrackDistanceIdlerState`](TrackDistanceIdlerState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-distance-idler.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/track-distance-idler.ts#L20)

<!-- END GENERATED -->
