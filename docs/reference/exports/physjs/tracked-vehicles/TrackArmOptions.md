[PhysJS Reference](../../index.md) / [Tracked Vehicles](index.md) / TrackArmOptions

# TrackArmOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/track-arm.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-arm.ts#L19)

**Usage**

```ts
interface TrackArmOptions
```

All offsets are from the assembled road wheel centre, in chassis axes.

## Import

```ts
import type { TrackArmOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TrackArmOptions
```

## Public Members

<a id="member-pivot"></a>
- `readonly pivot: NumericInput` — Pivot and centre of mass positions in metres. The pivot axis is chassis +X.
<a id="member-center"></a>
- `readonly center: NumericInput` — *Unverified: no doc comment*
<a id="member-mass"></a>
- `readonly mass: number` — Carrier mass and principal moments in the assembled chassis axes, kg and kg m².
<a id="member-inertia"></a>
- `readonly inertia: NumericInput` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number` — Bar rate, rotational damping and initial signed torque (N m/rad, N m s/rad, N m).
<a id="member-damping"></a>
- `readonly damping?: number` — *Unverified: no doc comment*
<a id="member-preload"></a>
- `readonly preload?: number` — *Unverified: no doc comment*
<a id="member-limits"></a>
- `readonly limits: NumericInput` — Lower and upper pitch stops in radians from the assembled position.
<a id="member-shock"></a>
- `readonly shock?: { readonly chassis: NumericInput; readonly arm: NumericInput; readonly damping: number; }` — Optional separate linear shock. Positive speed means increasing length.

## See Also

[`getTrackArmState`](getTrackArmState.md) · [`setTrackArmPreload`](setTrackArmPreload.md) · [`TrackArm`](TrackArm.md) · [`TrackArmState`](TrackArmState.md)

## Reference

- [Public API index](../../../API.md)
- [Tracked Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/track-arm.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/track-arm.ts#L19)

<!-- END GENERATED -->
