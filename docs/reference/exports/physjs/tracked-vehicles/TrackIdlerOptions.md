[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackIdlerOptions

# TrackIdlerOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-idler.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L19)

**Usage**

```ts
interface TrackIdlerOptions
```

All offsets are from the idler wheel centre at assembly, in chassis axes (m).

## Import

```ts
import type { TrackIdlerOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackIdlerOptions
```

## Public Members

<a id="member-center"></a>
- `readonly center: NumericInput` — Carrier centre of mass and location of the guided attachment.
<a id="member-guide"></a>
- `readonly guide: NumericInput` — *Unverified: no doc comment*
<a id="member-pitch"></a>
- `readonly pitch?: number` — Positive guide travel follows +Z, pitched toward +Y by this angle in radians.
<a id="member-limits"></a>
- `readonly limits: NumericInput` — Lower and upper travel stops in metres, including zero.
<a id="member-mass"></a>
- `readonly mass: number` — Carrier mass (kg) and principal moments in chassis axes (kg m²).
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — *Unverified: no doc comment*
<a id="member-wheelinertia"></a>
- `readonly wheelInertia?: NumericInput` — Optional principal moments of the idler in assembled XYZ, using the track wheelMass.
<a id="member-tensioner"></a>
- `readonly tensioner: { readonly chassis: NumericInput; readonly carrier: NumericInput; readonly stiffness: number; readonly damping?: number; readonly preload?: number; }` — Two spring eyes and the axial force law.

## See Also

[`getTrackIdlerState`](getTrackIdlerState.md) · [`setTrackIdlerPreload`](setTrackIdlerPreload.md) · [`TrackIdler`](TrackIdler.md) · [`TrackIdlerState`](TrackIdlerState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-idler.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/track-idler.ts#L19)

<!-- END GENERATED -->
