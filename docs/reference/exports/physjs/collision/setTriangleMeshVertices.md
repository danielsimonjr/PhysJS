[PhysJS Reference](../../index.md) / [Collision](index.md) / setTriangleMeshVertices

# setTriangleMeshVertices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:226`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/terrain.ts#L226)

**Usage**

```ts
setTriangleMeshVertices(world, mesh, vertices)
```

Move the vertices of a bound mesh in body coordinates, preserving topology and face IDs.

## Import

```ts
import { setTriangleMeshVertices } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setTriangleMeshVertices(world: World, mesh: TriangleMeshBinding, vertices: readonly NumericInput[]): void
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L226`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/terrain.ts#L226)

<!-- END GENERATED -->
