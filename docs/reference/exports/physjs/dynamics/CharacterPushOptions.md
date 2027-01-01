[PhysJS Reference](../../index.md) / [Dynamics](index.md) / CharacterPushOptions

# CharacterPushOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:636`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L636)

**Usage**

```ts
interface CharacterPushOptions
```

Parameters for a kinematic character that can push nearby dynamic obstacles.

## Import

```ts
import type { CharacterPushOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CharacterPushOptions
```

## Public Members

<a id="member-mass"></a>
- `readonly mass: number` — Mass used in the pairwise impulse, kg.
<a id="member-dt"></a>
- `readonly dt: number` — Duration of the attempted movement, seconds.
<a id="member-pushprediction"></a>
- `readonly pushPrediction?: number` — Extend the push search this many metres beyond the skin. Default 0.05.
<a id="member-autostep"></a>
- `readonly autostep?: CharacterAutostep` — *Unverified: no doc comment*
<a id="member-platformdt"></a>
- `readonly platformDt?: number` — Seconds of kinematic point velocity to transfer after a blocking hit. Default zero.
<a id="member-carrystanding"></a>
- `readonly carryStanding?: boolean` — Carry a standing or horizontally moving character on a supporting kinematic platform when `platformDt > 0`, and suppress inward pull on descending platforms. Default false (preserves Rapier 0.21 blocking-hit-only behavior).
<a id="member-groundprediction"></a>
- `readonly groundPrediction?: number` — Extra distance beyond skin used for support, without snapping the character. Default zero.
<a id="member-maxrecovery"></a>
- `readonly maxRecovery?: number` — Total correction budget in metres for a stationary overlapping character. Default zero.
<a id="member-maxslides"></a>
- `readonly maxSlides?: number` — *Unverified: no doc comment*
<a id="member-maxslope"></a>
- `readonly maxSlope?: number` — Steepest walkable slope from horizontal, radians.
<a id="member-minslideslope"></a>
- `readonly minSlideSlope?: number` — Minimum slope in radians where a downward input induces sliding. Default zero.
<a id="member-normalnudge"></a>
- `readonly normalNudge?: number` — Separate the next slide from the surface by this many metres. Defaults to zero.
<a id="member-slide"></a>
- `readonly slide?: boolean` — Continue sliding after contact. False stops at the first blocking hit.
<a id="member-snaptoground"></a>
- `readonly snapToGround?: number` — Maximum downward search distance after moving.
<a id="member-up"></a>
- `readonly up?: NumericInput` — *Unverified: no doc comment*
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
- `readonly types?: readonly ("dynamic" | "kinematic-position" | "kinematic-velocity" | "static")[]` — *Unverified: no doc comment*
<a id="member-predicate"></a>
- `readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean` — *Unverified: no doc comment*
<a id="member-skipinitial"></a>
- `readonly skipInitial?: boolean` — Skip time-zero hits, including touches and penetrations.
<a id="member-stopatpenetration"></a>
- `readonly stopAtPenetration?: boolean` — Return an initial touch or penetration even when stationary or separating. Default true.
<a id="member-trajectory"></a>
- `readonly trajectory?: MotionTrajectory` — Prescribed offsets from the constant-rate path. Exclusive with tangents and endRotation.
<a id="member-tangents"></a>
- `readonly tangents?: MotionTangents` — Optional Hermite pivot and rotation-vector derivatives over normalized time.
<a id="member-endrotation"></a>
- `readonly endRotation?: NumericInput` — Absolute final orientation for normalized linear interpolation. Exclusive with angularDisplacement.
<a id="member-linearslop"></a>
- `readonly linearSlop?: number` — Box-style core clearance in metres, typically 0.005. Exclusive with skin.
<a id="member-canencroach"></a>
- `readonly canEncroach?: boolean` — Permit an extra slop of travel from initial contact in a translation with linearSlop.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — *Unverified: no doc comment*
<a id="member-skin"></a>
- `readonly skin?: number` — Stop this many metres before touching.

## See Also

[`applyRayWheel`](applyRayWheel.md) · [`CharacterAutostep`](CharacterAutostep.md) · [`CharacterHit`](CharacterHit.md) · [`CharacterMove`](CharacterMove.md) · [`CharacterOptions`](CharacterOptions.md) · [`CharacterProposal`](CharacterProposal.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L636`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/controller.ts#L636)

<!-- END GENERATED -->
