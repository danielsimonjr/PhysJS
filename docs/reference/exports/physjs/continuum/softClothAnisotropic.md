[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClothAnisotropic

# softClothAnisotropic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:124`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-mesh.ts#L124)

**Usage**

```ts
softClothAnisotropic(origin, du, dv, nu, nv, warp, weft, shear)
```

Give warp (du), weft (dv) and both diagonal directions distinct spring coefficients. The material still controls the bending links.

## Import

```ts
import { softClothAnisotropic } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function softClothAnisotropic(origin: NumericInput, du: NumericInput, dv: NumericInput, nu: number, nv: number, warp: SoftSpring, weft: SoftSpring, shear: SoftSpring): SoftMesh
```

## See Also

[`softCloth`](softCloth.md) · [`softClothTube`](softClothTube.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md) · [`SoftMesh`](SoftMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L124`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/soft-mesh.ts#L124)

<!-- END GENERATED -->
