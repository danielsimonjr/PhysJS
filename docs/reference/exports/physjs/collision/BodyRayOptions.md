[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyRayOptions

# BodyRayOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:100`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/body-queries.ts#L100)

**Usage**

```ts
interface BodyRayOptions
```

Options for casting a ray directly against a single body.

## Import

```ts
import type { BodyRayOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyRayOptions
```

## Public Members

<a id="member-skipinitial"></a>
- `readonly skipInitial?: boolean` — Skip distance-zero hits. Positive exit distances from solid:false are retained.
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
<a id="member-features"></a>
- `readonly features?: boolean` — Identify the local feature and hit point. Defaults to false.
<a id="member-solid"></a>
- `readonly solid?: boolean` — False finds the exit surface when starting inside. Defaults to true.
<a id="member-rayconvention"></a>
- `readonly rayConvention?: "physjs" | "rapier"` — Use Rapier face numbers on boxes and its solid-interior normals for boxes, balls and capsules.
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
- Source [`functions/src/collision/body-queries.ts#L100`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/body-queries.ts#L100)

<!-- END GENERATED -->
