[PhysJS Reference](../../index.md) / [Collision](index.md) / RayOptions

# RayOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:83`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L83)

**Usage**

```ts
interface RayOptions
```

Ray filters and rules for rays that start inside a shape.

## Import

```ts
import type { RayOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface RayOptions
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

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L83`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L83)

<!-- END GENERATED -->
