[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyShapeCastOptions

# BodyShapeCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:103`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/body-queries.ts#L103)

**Usage**

```ts
interface BodyShapeCastOptions
```

Options for casting a shape directly against a single body.

## Import

```ts
import type { BodyShapeCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyShapeCastOptions
```

## Public Members

<a id="member-maxfraction"></a>
- `readonly maxFraction?: number` — Fraction of the full displacement to search, in `(0, 1]`. Defaults to `1`.
<a id="member-skipinitial"></a>
- `readonly skipInitial?: boolean` — Skip time-zero hits, including touches and penetrations.
<a id="member-stopatpenetration"></a>
- `readonly stopAtPenetration?: boolean` — Return an initial touch or penetration even when stationary or separating. Default true.
<a id="member-trajectory"></a>
- `readonly trajectory?: MotionTrajectory` — Prescribed offsets from the constant-rate path. Exclusive with tangents and endRotation.
<a id="member-tangents"></a>
- `readonly tangents?: MotionTangents` — Optional Hermite pivot and rotation-vector derivatives over normalized time.
<a id="member-angulardisplacement"></a>
- `readonly angularDisplacement?: NumericInput` — Total world rotation in radians, [angle] in 2D or axis times angle in 3D.
<a id="member-endrotation"></a>
- `readonly endRotation?: NumericInput` — Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement.
<a id="member-linearslop"></a>
- `readonly linearSlop?: number` — Box-style core clearance in metres, typically 0.005. Exclusive with skin.
<a id="member-canencroach"></a>
- `readonly canEncroach?: boolean` — Permit an extra slop of travel from initial contact in a translation with linearSlop.
<a id="member-pivot"></a>
- `readonly pivot?: NumericInput` — World centre of rotation at the start. Defaults to the shape origin.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*
<a id="member-skin"></a>
- `readonly skin?: number` — Stop this many metres before touching.
<a id="member-slide"></a>
- `readonly slide?: boolean` — Ignore initial touches when travelling away from or tangent to the surface.
<a id="member-flags"></a>
- `readonly flags?: number` — Bitwise OR of QueryFilterFlags, applied alongside the other restrictions.
<a id="member-excludebody"></a>
- `readonly excludeBody?: BodyHandle` — *Unverified: no doc comment*
<a id="member-excludecollider"></a>
- `readonly excludeCollider?: ColliderHandle` — *Unverified: no doc comment*
<a id="member-excludesensors"></a>
- `readonly excludeSensors?: boolean` — *Unverified: no doc comment*
<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*
<a id="member-types"></a>
- `readonly types?: readonly ("static" | "dynamic" | "kinematic-position" | "kinematic-velocity")[]` — *Unverified: no doc comment*
<a id="member-predicate"></a>
- `readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean` — *Unverified: no doc comment*
<a id="member-bodyposition"></a>
- `readonly bodyPosition?: NumericInput` — Hypothetical world position of the target body (defaults to its current position).
<a id="member-bodyrotation"></a>
- `readonly bodyRotation?: NumericInput` — Hypothetical world orientation of the target body (defaults to its current rotation).
<a id="member-bodyframe"></a>
- `readonly bodyFrame?: BodyQueryFrame` — Interpret `bodyPosition`/`bodyRotation` in the solver COM frame (default) or authored origin frame.

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L103`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/body-queries.ts#L103)

<!-- END GENERATED -->
