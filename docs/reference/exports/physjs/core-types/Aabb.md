[PhysJS Reference](../../index.md) / [Core Types](index.md) / Aabb

# Aabb

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`core/src/types/collision.ts:10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/types/collision.ts#L10)

**Usage**

```ts
interface Aabb
```

An axis-aligned bounding box, world frame, metres.

## Import

```ts
import type { Aabb } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Aabb
```

## Public Members

<a id="member-min"></a>
- `readonly min: readonly [number, number, number]` — Lowest corner.
<a id="member-max"></a>
- `readonly max: readonly [number, number, number]` — Highest corner.

## See Also

[`ContactManifold`](ContactManifold.md) · [`ContactPoint`](ContactPoint.md) · [`RayHit`](RayHit.md) · [`BodyDescriptor`](BodyDescriptor.md) · [`BodyEvent`](BodyEvent.md) · [`BodyHandle`](BodyHandle.md)

## Reference

- [Public API index](../../../API.md)
- [Core Types category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/types/collision.ts#L10`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/core/src/types/collision.ts#L10)

<!-- END GENERATED -->
