[PhysJS Reference](../../index.md) / [Collision](index.md) / createDynamicTree

# createDynamicTree

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/dynamic-tree.ts:195`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/dynamic-tree.ts#L195)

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

[`aabbOverlap`](aabbOverlap.md) · [`DynamicTree`](DynamicTree.md) · [`TreeHit`](TreeHit.md) · [`addTriangleMesh`](addTriangleMesh.md) · [`BodyCastHit`](BodyCastHit.md) · [`BodyCastOptions`](BodyCastOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/dynamic-tree.ts#L195`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/dynamic-tree.ts#L195)

<!-- END GENERATED -->
