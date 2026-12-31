[PhysJS Reference](../../index.md) / [Collision](index.md) / TreeHit

# TreeHit

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/dynamic-tree.ts#L23)

**Usage**

```ts
interface TreeHit
```

Candidate reported by a spatial tree query.

## Import

```ts
import type { TreeHit } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TreeHit<T>
```

## Public Members

<a id="member-id"></a>
- `id: T` — *Unverified: no doc comment*
<a id="member-fraction"></a>
- `fraction: number` — Earliest fraction along the supplied translation, in [0,1].

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`createDynamicTree`](createDynamicTree.md) · [`DynamicTree`](DynamicTree.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/dynamic-tree.ts#L23)

<!-- END GENERATED -->
