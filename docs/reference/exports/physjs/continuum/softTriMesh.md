[PhysJS Reference](../../index.md) / [Continuum](index.md) / softTriMesh

# softTriMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:301`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-mesh.ts#L301)

**Usage**

```ts
softTriMesh(vertices, triangles)
```

Build structural edges and bending hinges of a triangular surface. Boundary edges get a spring only. More than two incident triangles make the choice of a bending pair ambiguous.

## Import

```ts
import { softTriMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softTriMesh(vertices: readonly NumericInput[], triangles: readonly NumericInput[]): SoftMesh & { shapeMatching: SoftSpring; }
```

## See Also

[`softCloth`](softCloth.md) · [`softClothAnisotropic`](softClothAnisotropic.md) · [`softClothTube`](softClothTube.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L301`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/soft-mesh.ts#L301)

<!-- END GENERATED -->
