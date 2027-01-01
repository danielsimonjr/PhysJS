[PhysJS Reference](../../index.md) / [Collision](index.md) / MoverCastOptions

# MoverCastOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:1034`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L1034)

**Usage**

```ts
interface MoverCastOptions
```

Options for {@link castMover}.

## Import

```ts
import type { MoverCastOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface MoverCastOptions
```

## Public Members

<a id="member-linearslop"></a>
- `readonly linearSlop?: number` — Linear slop used for conservative encroachment, metres. Defaults to 0.005 m.
<a id="member-canencroach"></a>
- `readonly canEncroach?: boolean` — Whether the mover may encroach within `linearSlop`. Defaults to true in 2D or for rounded/curved 3D movers.
<a id="member-maxfraction"></a>
- `readonly maxFraction?: number` — Maximum fraction in (0, 1] along `translation`. Defaults to 1.
<a id="member-rotation"></a>
- `readonly rotation?: NumericInput` — Initial mover orientation. An angle in 2D or a wxyz quaternion in 3D.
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

[`BodyOverlapOptions`](BodyOverlapOptions.md) · [`castMover`](castMover.md) · [`CastOptions`](CastOptions.md) · [`CastVisit`](CastVisit.md) · [`characterContactPatches`](characterContactPatches.md) · [`characterContacts`](characterContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L1034`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/queries.ts#L1034)

<!-- END GENERATED -->
