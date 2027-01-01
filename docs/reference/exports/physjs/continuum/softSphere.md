[PhysJS Reference](../../index.md) / [Continuum](index.md) / softSphere

# softSphere

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:358`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-mesh.ts#L358)

**Usage**

```ts
softSphere(center, radius, subdivisions)
```

Closed, volume-preserving icosphere. Each level quarters every face, sharing projected midpoints across adjacent triangles.

## Import

```ts
import { softSphere } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softSphere(center: NumericInput, radius: number, subdivisions: number): SoftMesh & { volumeFactor: number; }
```

## See Also

[`softCloth`](softCloth.md) · [`softClothAnisotropic`](softClothAnisotropic.md) · [`softClothTube`](softClothTube.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L358`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-mesh.ts#L358)

<!-- END GENERATED -->
