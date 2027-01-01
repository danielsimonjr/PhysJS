[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftMesh

# SoftMesh

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-mesh.ts#L24)

**Usage**

```ts
interface SoftMesh
```

Particle positions and connectivity of a soft body.

## Import

```ts
import type { SoftMesh } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftMesh
```

## Public Members

<a id="member-positions"></a>
- `readonly positions: readonly NumericInput[]` — Particle positions in world coordinates.
<a id="member-edges"></a>
- `readonly edges?: readonly NumericInput[]` — Endpoints of structural springs. Cell edges are included automatically.
<a id="member-edgeoverrides"></a>
- `readonly edgeOverrides?: readonly SoftEdgeOverride[]` — Individual spring coefficients and strength multipliers.
<a id="member-bendedges"></a>
- `readonly bendEdges?: readonly NumericInput[]` — Additional springs between second neighbours.
<a id="member-dihedrals"></a>
- `readonly dihedrals?: readonly NumericInput[]` — Shared edge, then the opposite particle of each incident triangle.
<a id="member-cells"></a>
- `readonly cells?: readonly NumericInput[]` — Triangles in 2D or tetrahedra in 3D.
<a id="member-surface"></a>
- `readonly surface?: readonly NumericInput[]` — Oriented segments in 2D or triangles in 3D, for bodies without cells.
<a id="member-particleradius"></a>
- `readonly particleRadius?: number` — Collision radius in metres. Zero disables particle colliders.

## See Also

[`softCloth`](softCloth.md) · [`softClothAnisotropic`](softClothAnisotropic.md) · [`softClothTube`](softClothTube.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-mesh.ts#L24)

<!-- END GENERATED -->
