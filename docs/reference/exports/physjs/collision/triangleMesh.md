[PhysJS Reference](../../index.md) / [Collision](index.md) / triangleMesh

# triangleMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L110)

**Usage**

```ts
triangleMesh(vertices, indices, options)
```

An indexed triangle soup. Indices are flat zero-based triples.

## Import

```ts
import { triangleMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function triangleMesh(vertices: readonly NumericInput[], indices: NumericInput, options?: SurfaceOptions): ColliderDescriptor[]
```

## See Also

[`addTriangleMesh`](addTriangleMesh.md) · [`chain2d`](chain2d.md) · [`ChainOptions`](ChainOptions.md) · [`heightfield`](heightfield.md) · [`HeightfieldOptions`](HeightfieldOptions.md) · [`setTerrainGeometry`](setTerrainGeometry.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/collision/terrain.ts#L110)

<!-- END GENERATED -->
