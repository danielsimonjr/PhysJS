[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackGroundState

# TrackGroundState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-ground.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-ground.ts#L21)

**Usage**

```ts
interface TrackGroundState
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { TrackGroundState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackGroundState
```

## Public Members

<a id="member-points"></a>
- `readonly points: number` — Number of positively loaded points, counting substeps.
<a id="member-impulse"></a>
- `readonly impulse: readonly number[]` — Integrated terrain impulse on this belt in world N s.
<a id="member-force"></a>
- `readonly force: readonly number[]` — Mean world force and moment about the chassis centre in N and N m.
<a id="member-torque"></a>
- `readonly torque: readonly number[]` — *Unverified: no doc comment*
<a id="member-load"></a>
- `readonly load: number` — Sum of the positive normal impulses divided by dt, in N.
<a id="member-thrust"></a>
- `readonly thrust: number` — Mean force components along chassis +Z and +X in N.
<a id="member-lateral"></a>
- `readonly lateral: number` — *Unverified: no doc comment*
<a id="member-slip"></a>
- `readonly slip: { readonly longitudinal: number; readonly lateral: number; readonly speed: number; }` — Normal impulse weighted slip of the shoe relative to its support. Signed chassis +Z and +X components and mean tangential speed, m/s.
<a id="member-center"></a>
- `readonly center?: readonly number[]` — Normal impulse weighted contact location in world m. Absent in air.

## See Also

[`measureTrackDrive`](measureTrackDrive.md) · [`stepTrackDrive`](stepTrackDrive.md) · [`TrackDriveMotion`](TrackDriveMotion.md) · [`TrackDriveStep`](TrackDriveStep.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-ground.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-ground.ts#L21)

<!-- END GENERATED -->
