[PhysJS Reference](../../index.md) / [Continuum](index.md) / hexaPoint

# hexaPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/hexahedron.ts:355`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/hexahedron.ts#L355)

**Usage**

```ts
hexaPoint(s, index, coordinates)
```

Interpolate at natural coordinates (r,s,t) in [−1,1]³.

## Import

```ts
import { hexaPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function hexaPoint(s: Mesh, index: number, coordinates: Vec): { rest: number[]; displacement: number[]; position: number[]; velocity: number[]; weights: number[]; gradients: number[][]; }
```

## See Also

[`hexaCurvature`](hexaCurvature.md) · [`hexaFaceForces`](hexaFaceForces.md) · [`HexaGeometry`](HexaGeometry.md) · [`hexaVolume`](hexaVolume.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/hexahedron.ts#L355`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/hexahedron.ts#L355)

<!-- END GENERATED -->
