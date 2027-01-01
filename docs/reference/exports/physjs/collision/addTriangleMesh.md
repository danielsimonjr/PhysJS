[PhysJS Reference](../../index.md) / [Collision](index.md) / addTriangleMesh

# addTriangleMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:481`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/terrain.ts#L481)

**Usage**

```ts
addTriangleMesh(world, body, vertices, indices, options?)
```

Attach an indexed mesh and retain a private copy of the connectivity for vertex edits.

## Import

```ts
import { addTriangleMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function addTriangleMesh(world: World, body: BodyHandle, vertices: readonly NumericInput[], indices: NumericInput, options?: TriangleMeshOptions): TriangleMeshBinding
```

## See Also

[`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`heightfield2d`](heightfield2d.md) · [`Heightfield2dOptions`](Heightfield2dOptions.md) · [`HeightfieldOptions`](HeightfieldOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L481`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/terrain.ts#L481)

<!-- END GENERATED -->
