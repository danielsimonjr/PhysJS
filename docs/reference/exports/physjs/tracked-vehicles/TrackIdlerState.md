[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackIdlerState

# TrackIdlerState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-idler.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/track-idler.ts#L52)

**Usage**

```ts
interface TrackIdlerState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackIdlerState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackIdlerState
```

## Public Members

<a id="member-travel"></a>
- `readonly travel: number` — Travel along the guide and its rate (m, m/s).
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-spinspeed"></a>
- `readonly spinSpeed: number` — Wheel spin relative to the carriage, about +X (rad/s).
<a id="member-force"></a>
- `readonly force: readonly number[]` — Last guide reaction on the carrier (world N and N m), including any stop.
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — *Unverified: no doc comment*
<a id="member-stopforce"></a>
- `readonly stopForce: number` — *Unverified: no doc comment*
<a id="member-bearing"></a>
- `readonly bearing: { readonly force: readonly number[]; readonly torque: readonly number[]; }` — Last bearing reaction on the wheel, including any axle motor.
<a id="member-tensioner"></a>
- `readonly tensioner: { readonly length: number; readonly speed: number; readonly ratio: number; readonly preload: number; readonly force: number; readonly alongGuide: number; readonly elasticEnergy: number; readonly dampingPower: number; readonly reaction: readonly number[]; }` — *Unverified: no doc comment*

## See Also

[`getTrackIdlerState`](getTrackIdlerState.md) · [`setTrackIdlerPreload`](setTrackIdlerPreload.md) · [`TrackIdler`](TrackIdler.md) · [`TrackIdlerOptions`](TrackIdlerOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-idler.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/track-idler.ts#L52)

<!-- END GENERATED -->
