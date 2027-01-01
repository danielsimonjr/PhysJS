[PhysJS Reference](../../index.md) / [Continuum](index.md) / softClothTube

# softClothTube

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-mesh.ts:241`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-mesh.ts#L241)

**Usage**

```ts
softClothTube(origin, axis, radiusStart, radiusEnd, numAround, numAlong)
```

Open cloth tube, indexed ring first, then angle. The supplied axis is the displacement from the centre of the first ring to the last.

## Import

```ts
import { softClothTube } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function softClothTube(origin: NumericInput, axis: NumericInput, radiusStart: number, radiusEnd: number, numAround: number, numAlong: number): SoftMesh
```

## See Also

[`softCloth`](softCloth.md) · [`softClothAnisotropic`](softClothAnisotropic.md) · [`softDisk`](softDisk.md) · [`SoftEdgeOverride`](SoftEdgeOverride.md) · [`softGrid`](softGrid.md) · [`SoftMesh`](SoftMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-mesh.ts#L241`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/soft-mesh.ts#L241)

<!-- END GENERATED -->
