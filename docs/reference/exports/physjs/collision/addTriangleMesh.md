[PhysJS Reference](../../index.md) / [Collision](index.md) / addTriangleMesh

# addTriangleMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:207`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/terrain.ts#L207)

**Usage**

```ts
addTriangleMesh(world, body, vertices, indices, options)
```

Attach an indexed mesh and retain a private copy of the connectivity for vertex edits.

## Import

```ts
import { addTriangleMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addTriangleMesh(world: World, body: BodyHandle, vertices: readonly NumericInput[], indices: NumericInput, options?: SurfaceOptions): TriangleMeshBinding
```

## See Also

[`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L207`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/terrain.ts#L207)

<!-- END GENERATED -->
