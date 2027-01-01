[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDistanceIdlerState

# TrackDistanceIdlerState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-distance-idler.ts:50`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-distance-idler.ts#L50)

**Usage**

```ts
interface TrackDistanceIdlerState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackDistanceIdlerState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDistanceIdlerState
```

## Public Members

<a id="member-angle"></a>
- `readonly angle: number` — Idler carrier pitch and rate relative to chassis +X, in rad and rad/s.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-spinspeed"></a>
- `readonly spinSpeed: number` — Wheel spin relative to the idler carrier, in rad/s.
<a id="member-pivot"></a>
- `readonly pivot: { readonly force: number[]; readonly torque: number[]; }` — Pivot and bearing wrenches on carrier and wheel in world N and N m.
<a id="member-bearing"></a>
- `readonly bearing: { readonly force: number[]; readonly torque: number[]; }` — *Unverified: no doc comment*
<a id="member-tensioner"></a>
- `readonly tensioner: { readonly length: number; readonly speed: number; readonly prescribed: number; readonly distance: number; readonly remaining: number; readonly reaction: readonly number[]; readonly force: number; readonly carrierTorque: number; readonly armTorque: number; }` — *Unverified: no doc comment*

## See Also

[`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) · [`setTrackIdlerDistance`](setTrackIdlerDistance.md) · [`TrackDistanceIdler`](TrackDistanceIdler.md) · [`TrackDistanceIdlerOptions`](TrackDistanceIdlerOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-distance-idler.ts#L50`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-distance-idler.ts#L50)

<!-- END GENERATED -->
