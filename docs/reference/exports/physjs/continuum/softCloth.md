[PhysJS Reference](../../index.md) / [Continuum](index.md) / softCloth

# softCloth

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:78`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-mesh.ts#L78)

**Usage**

```ts
softCloth(origin, du, dv, nu, nv)
```

Structural warp, weft, both diagonals, plus second-neighbour bending springs.

## Import

```ts
import { softCloth } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softCloth(origin: NumericInput, du: NumericInput, dv: NumericInput, nu: number, nv: number): SoftMesh
```

## See Also

[`softClothAnisotropic`](softClothAnisotropic.md) · [`softClothTube`](softClothTube.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md) · [`SoftMesh`](SoftMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L78`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/soft-mesh.ts#L78)

<!-- END GENERATED -->
