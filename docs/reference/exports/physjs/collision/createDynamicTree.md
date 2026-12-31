[PhysJS Reference](../../index.md) / [Collision](index.md) / createDynamicTree

# createDynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:129`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/dynamic-tree.ts#L129)

**Usage**

```ts
createDynamicTree(padding)
```

Create a dynamic AABB tree for world-space bounds. Use z=0 in the plane.

## Import

```ts
import { createDynamicTree } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createDynamicTree<T extends number = number>(padding?: number): DynamicTree<T>
```

## See Also

[`aabbOverlap`](aabbOverlap.md) · [`DynamicTree`](DynamicTree.md) · [`TreeHit`](TreeHit.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`CastOptions`](CastOptions.md) · [`castRayOnShape`](castRayOnShape.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L129`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/dynamic-tree.ts#L129)

<!-- END GENERATED -->
