[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackState

# TrackState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tracks.ts#L92)

**Usage**

```ts
interface TrackState
```

State of one track.

## Import

```ts
import type { TrackState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackState
```

## Public Members

<a id="member-distance"></a>
- `distance: number` — Signed total belt travel in metres. Positive moves the lower run rearward.
<a id="member-angularvelocity"></a>
- `angularVelocity: number` — Signed sprocket speed in rad/s.

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tracks.ts#L92)

<!-- END GENERATED -->
