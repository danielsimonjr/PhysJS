[PhysJS Reference](../../index.md) / [Collision](index.md) / setTerrainGeometry

# setTerrainGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:159`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/terrain.ts#L159)

**Usage**

```ts
setTerrainGeometry(world, handles, descriptors)
```

Replace an ordered set of triangle or segment geometries on one body. Retain per-face material, mass mode, masks, sensors and enabled flags. Regenerate the descriptors with triangleMesh, heightfield or chain2d.

## Import

```ts
import { setTerrainGeometry } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function setTerrainGeometry(world: World, handles: readonly ColliderHandle[], descriptors: readonly ColliderDescriptor[]): void
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L159`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/collision/terrain.ts#L159)

<!-- END GENERATED -->
