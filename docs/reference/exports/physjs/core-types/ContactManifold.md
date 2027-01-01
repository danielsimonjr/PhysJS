[PhysJS Reference](../../index.md) / [Core Types](index.md) / ContactManifold

# ContactManifold

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collision.ts:40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/collision.ts#L40)

**Usage**

```ts
interface ContactManifold
```

The contact between two colliders.

## Import

```ts
import type { ContactManifold } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactManifold
```

## Public Members

<a id="member-collidera"></a>
- `readonly colliderA: ColliderHandle` — First collider; the lower handle of the pair.
<a id="member-colliderb"></a>
- `readonly colliderB: ColliderHandle` — Second collider.
<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — Body of `colliderA`.
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — Body of `colliderB`.
<a id="member-normal"></a>
- `readonly normal: readonly [number, number, number]` — Unit normal pointing from A to B. Rolling patches use the first point's normal.
<a id="member-points"></a>
- `readonly points: readonly ContactPoint[]` — Contact points, deepest first except for persistent rolling slots. At most `COLLISION_DEFAULTS.maxManifoldPoints`.

## See Also

[`Aabb`](Aabb.md) · [`ContactPoint`](ContactPoint.md) · [`RayHit`](RayHit.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collision.ts#L40`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/types/collision.ts#L40)

<!-- END GENERATED -->
