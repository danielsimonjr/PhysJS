[PhysJS Reference](../../index.md) / [Collision](index.md) / BodyProjectionOptions

# BodyProjectionOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/body-queries.ts:109`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L109)

**Usage**

```ts
interface BodyProjectionOptions
```

Options for projecting a point onto a single body.

## Import

```ts
import type { BodyProjectionOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BodyProjectionOptions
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
- `readonly types?: readonly ("dynamic" | "kinematic-position" | "kinematic-velocity" | "static")[]` — *Unverified: no doc comment*
<a id="member-predicate"></a>
- `readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean` — *Unverified: no doc comment*
<a id="member-bodyposition"></a>
- `readonly bodyPosition?: NumericInput` — Hypothetical world position of the target body (defaults to its current position).
<a id="member-bodyrotation"></a>
- `readonly bodyRotation?: NumericInput` — Hypothetical world orientation of the target body (defaults to its current rotation).
<a id="member-bodyframe"></a>
- `readonly bodyFrame?: BodyQueryFrame` — Interpret `bodyPosition`/`bodyRotation` in the solver COM frame (default) or authored origin frame.

## See Also

[`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md) · [`BodyMoverOptions`](BodyMoverOptions.md) · [`bodyPartCastOptions`](bodyPartCastOptions.md) · [`BodyPoseOverride`](BodyPoseOverride.md) · [`BodyQueryFrame`](BodyQueryFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/body-queries.ts#L109`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/body-queries.ts#L109)

<!-- END GENERATED -->
