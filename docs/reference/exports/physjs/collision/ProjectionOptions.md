[PhysJS Reference](../../index.md) / [Collision](index.md) / ProjectionOptions

# ProjectionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:600`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L600)

**Usage**

```ts
interface ProjectionOptions
```

Point projection filter and treatment of interior points.

## Import

```ts
import type { ProjectionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ProjectionOptions
```

## Public Members

<a id="member-solid"></a>
- `readonly solid?: boolean` — False searches the boundary even when inside a solid. Defaults to true.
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

## See Also

[`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md) · [`collideMover`](collideMover.md) · [`FeatureProjection`](FeatureProjection.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L600`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/queries.ts#L600)

<!-- END GENERATED -->
