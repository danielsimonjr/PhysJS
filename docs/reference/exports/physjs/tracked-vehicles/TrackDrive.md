[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackDrive

# TrackDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-drive.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/track-drive.ts#L100)

**Usage**

```ts
interface TrackDrive
```

Stable handles and IDs. The world owns all of the evolving state.

## Import

```ts
import type { TrackDrive } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackDrive
```

## Public Members

<a id="member-chassis"></a>
- `readonly chassis: BodyHandle` — *Unverified: no doc comment*
<a id="member-carrier"></a>
- `readonly carrier: BodyHandle` — *Unverified: no doc comment*
<a id="member-input"></a>
- `readonly input: JointHandle` — Transverse carrier hinge, including when driven through a reduction.
<a id="member-conical"></a>
- `readonly conical?: { readonly body: BodyHandle; readonly shaft: JointHandle; readonly id: string; }` — Pinion body, longitudinal input hinge and coupling ID, when fitted.
<a id="member-left"></a>
- `readonly left: ArticulatedTrack` — *Unverified: no doc comment*
<a id="member-right"></a>
- `readonly right: ArticulatedTrack` — *Unverified: no doc comment*
<a id="member-differential"></a>
- `readonly differential: string` — *Unverified: no doc comment*
<a id="member-lock"></a>
- `readonly lock: string` — *Unverified: no doc comment*
<a id="member-leftbrake"></a>
- `readonly leftBrake: string` — *Unverified: no doc comment*
<a id="member-rightbrake"></a>
- `readonly rightBrake: string` — *Unverified: no doc comment*

## See Also

[`applyTrackDrive`](applyTrackDrive.md) · [`createTrackDrive`](createTrackDrive.md) · [`getTrackDriveState`](getTrackDriveState.md) · [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) · [`TrackDriveInput`](TrackDriveInput.md) · [`TrackDriveOptions`](TrackDriveOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-drive.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/track-drive.ts#L100)

<!-- END GENERATED -->
