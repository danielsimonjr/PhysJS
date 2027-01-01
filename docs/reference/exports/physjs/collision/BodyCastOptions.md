[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyCastOptions

# BodyCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:91`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L91)

**Usage**

```ts
interface BodyCastOptions
```

Options for sweeping a body's colliders through the world.

## Import

```ts
import type { BodyCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyCastOptions
```

## Public Members

<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*
<a id="member-skipinitial"></a>
- `readonly skipInitial?: boolean` — Skip time-zero hits, including touches and penetrations.
<a id="member-flags"></a>
- `readonly flags?: number` — Bitwise OR of QueryFilterFlags, applied alongside the other restrictions.
<a id="member-excludebody"></a>
- `readonly excludeBody?: BodyHandle` — *Unverified: no doc comment*
<a id="member-excludecollider"></a>
- `readonly excludeCollider?: ColliderHandle` — *Unverified: no doc comment*
<a id="member-excludesensors"></a>
- `readonly excludeSensors?: boolean` — *Unverified: no doc comment*
<a id="member-types"></a>
- `readonly types?: readonly ("static" | "dynamic" | "kinematic-position" | "kinematic-velocity")[]` — *Unverified: no doc comment*
<a id="member-predicate"></a>
- `readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean` — *Unverified: no doc comment*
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
<a id="member-skin"></a>
- `readonly skin?: number` — Stop this many metres before touching.
<a id="member-slide"></a>
- `readonly slide?: boolean` — Ignore initial touches when travelling away from or tangent to the surface.
<a id="member-position"></a>
- `readonly position?: NumericInput` — Hypothetical world position (defaults to the body's current position).
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Hypothetical world orientation (defaults to the body's current rotation).
<a id="member-frame"></a>
- `readonly frame?: BodyQueryFrame` — Interpret `position`/`rotation` in the solver COM frame (default) or authored origin frame.

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyProjectionOptions`](BodyProjectionOptions.md) · [`BodyQueryFrame`](BodyQueryFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L91`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/body-queries.ts#L91)

<!-- END GENERATED -->
