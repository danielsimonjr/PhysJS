[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackContact

# TrackContact

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tracks.ts:121`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L121)

**Usage**

```ts
interface TrackContact
```

Contact of a track with the terrain.

## Import

```ts
import type { TrackContact } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackContact
```

## Public Members

<a id="member-index"></a>
- `readonly index: number` — *Unverified: no doc comment*
<a id="member-length"></a>
- `readonly length: number` — Length of this shoe on the straight lower run.
<a id="member-support"></a>
- `readonly support: BodyHandle | undefined` — Rigid support, or undefined for a deformable-soil footprint.
<a id="member-point"></a>
- `readonly point: number[]` — *Unverified: no doc comment*
<a id="member-normal"></a>
- `readonly normal: number[]` — *Unverified: no doc comment*
<a id="member-compression"></a>
- `readonly compression: number` — *Unverified: no doc comment*
<a id="member-normalload"></a>
- `readonly normalLoad: number` — *Unverified: no doc comment*
<a id="member-slip"></a>
- `readonly slip: number` — Belt speed minus relative forward speed in m/s.
<a id="member-lateralspeed"></a>
- `readonly lateralSpeed: number` — Lateral speed of the chassis relative to the ground, in m/s.
<a id="member-traction"></a>
- `readonly traction: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force: number[]` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number[]` — Resultant moment on the chassis about its centre of mass in N m.

## See Also

[`applyTrackedVehicle`](applyTrackedVehicle.md) · [`createTrackedVehicle`](createTrackedVehicle.md) · [`TrackedVehicle`](TrackedVehicle.md) · [`TrackedVehicleInput`](TrackedVehicleInput.md) · [`TrackedVehicleOptions`](TrackedVehicleOptions.md) · [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tracks.ts#L121`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/tracks.ts#L121)

<!-- END GENERATED -->
