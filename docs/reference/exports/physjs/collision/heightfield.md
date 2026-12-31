[PhysJS Reference](../../index.md) / [Collision](index.md) / heightfield

# heightfield

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/terrain.ts#L131)

**Usage**

```ts
heightfield(heights, options)
```

Triangulate a rectangular row-major grid. Columns run along +x, rows along +z.

## Import

```ts
import { heightfield } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function heightfield(heights: readonly NumericInput[], options?: HeightfieldOptions): ColliderDescriptor[]
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md) · [`setTriangleMeshVertices`](setTriangleMeshVertices.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/collision/terrain.ts#L131)

<!-- END GENERATED -->
