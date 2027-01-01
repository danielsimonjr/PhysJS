[PhysJS Reference](../../index.md) / [Core Types](index.md) / ContactPoint

# ContactPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collision.ts:18`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collision.ts#L18)

**Usage**

```ts
interface ContactPoint
```

One point of a contact manifold.

## Import

```ts
import type { ContactPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ContactPoint
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly [number, number, number]` — Contact between the geometric surfaces before contact skins, metres. Usually the midpoint. A Box2D chain vertex pair uses the segment endpoint.
<a id="member-depth"></a>
- `readonly depth: number` — Penetration including both contact skins, metres. A negative value denotes separation. A Box2D chain patch may clip beyond the pair margin.
<a id="member-roller"></a>
- `readonly roller?: { readonly normal: readonly [number, number, number]; readonly pointA: readonly [number, number, number]; readonly pointB: readonly [number, number, number]; readonly localA: readonly [number, number, number]; readonly localB: readonly [number, number, number]; readonly age: number; }` — Optional rolling support. Each point keeps its own A-to-B world normal and lever arms on the effective surfaces. Local anchors include the contact envelope and are in the collider frames.

## See Also

[`Aabb`](Aabb.md) · [`ContactManifold`](ContactManifold.md) · [`RayHit`](RayHit.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collision.ts#L18`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/core/src/types/collision.ts#L18)

<!-- END GENERATED -->
