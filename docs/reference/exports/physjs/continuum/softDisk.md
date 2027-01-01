[PhysJS Reference](../../index.md) / [Continuum](index.md) / softDisk

# softDisk

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:213`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-mesh.ts#L213)

**Usage**

```ts
softDisk(center, radius, particles)
```

Closed 2D ring. The enclosed area is held by one global constraint.

## Import

```ts
import { softDisk } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softDisk(center: NumericInput, radius: number, particles: number): SoftMesh & { volumeFactor: number; }
```

## See Also

[`softCloth`](softCloth.md) · [`softClothAnisotropic`](softClothAnisotropic.md) · [`softClothTube`](softClothTube.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md) · [`SoftMesh`](SoftMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L213`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/soft-mesh.ts#L213)

<!-- END GENERATED -->
