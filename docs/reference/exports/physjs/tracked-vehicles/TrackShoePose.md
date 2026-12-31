[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackShoePose

# TrackShoePose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:112`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tracks.ts#L112)

**Usage**

```ts
interface TrackShoePose
```

Pose of an individual track shoe.

## Import

```ts
import type { TrackShoePose } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackShoePose
```

## Public Members

<a id="member-index"></a>
- `readonly index: number` — *Unverified: no doc comment*
<a id="member-position"></a>
- `readonly position: number[]` — Unloaded centre, tangent for positive travel and outward normal, in chassis coordinates.
<a id="member-tangent"></a>
- `readonly tangent: number[]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: number[]` — *Unverified: no doc comment*

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackContact`](TrackContact.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L112`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/tracks.ts#L112)

<!-- END GENERATED -->
