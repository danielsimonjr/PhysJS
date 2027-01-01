[PhysJS Reference](../../index.md) / [Collision](index.md) / VhacdFillMode

# VhacdFillMode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/collision/decompose-vhacd.ts:28`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/decompose-vhacd.ts#L28)

**Usage**

```ts
decomposeMesh(vertices, indices, { mode: "vhacd", fillMode })
```

Select which voxels V-HACD uses when it fits convex hulls.

## Import

```ts
import type { VhacdFillMode } from '@danielsimonjr/physjs';
```

## Details

- `'flood'` fills enclosed cavities. This is the default.
- `'raycast'` preserves cavities in a closed mesh.
- `'surface'` keeps only the voxels that the triangles touch. Use it for open meshes.

### TypeScript signatures

```ts
type VhacdFillMode = 'flood' | 'surface' | 'raycast';
```

## See Also

[`decomposeMesh`](decomposeMesh.md) · [`MeshDecompositionOptions`](MeshDecompositionOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decompose-vhacd.ts#L28`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/collision/decompose-vhacd.ts#L28)

<!-- END GENERATED -->
