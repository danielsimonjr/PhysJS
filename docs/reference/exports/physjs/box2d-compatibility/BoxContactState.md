[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / BoxContactState

# BoxContactState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/box-contact-events.ts:48`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-contact-events.ts#L48)

**Usage**

```ts
interface BoxContactState
```

Contact lifetimes retained separately from the PhysJS touch and impulse caches. Meshes are keyed by the first collider in each native child.

## Import

```ts
import type { BoxContactState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface BoxContactState
```

## Public Members

<a id="member-bounds"></a>
- `readonly bounds: ReadonlyMap<ColliderHandle, Aabb>` — Native padded proxy bounds, in world space.
<a id="member-pairs"></a>
- `readonly pairs: readonly Subscription[]` — Allocated contacts, including separated and unsubscribed pairs.
<a id="member-filterframe"></a>
- `readonly filterFrame?: number` — Total command steps consumed with allocation-time host filtering.
<a id="member-filtermoves"></a>
- `readonly filterMoves?: readonly ColliderHandle[]` — Solid proxy moves in a native image awaiting their first detection.
<a id="member-awakebodies"></a>
- `readonly awakeBodies?: readonly BodyHandle[]` — Box3D solver order that buffers integrated proxy moves for the next allocation pass. Older checkpoints fall back to body binding order.
<a id="member-contactrecycling"></a>
- `readonly contactRecycling?: "box"` — Resume separated convex pairs and effective Box3D patch materials.

## See Also

[`applyWind`](applyWind.md) · [`box3DContactHooks`](box3DContactHooks.md) · [`Box3DContactOptions`](Box3DContactOptions.md) · [`Box3DMixCallback`](Box3DMixCallback.md) · [`BoxBodyCastOptions`](BoxBodyCastOptions.md) · [`BoxBodyEvent`](BoxBodyEvent.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-contact-events.ts#L48`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-contact-events.ts#L48)

<!-- END GENERATED -->
