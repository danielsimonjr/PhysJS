[PhysJS Reference](../../index.md) / [Continuum](index.md) / tetraPoint

# tetraPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/quadratic-tetra.ts:322`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/quadratic-tetra.ts#L322)

**Usage**

```ts
tetraPoint(s, index, coordinates)
```

Interpolate the state at (r,s,t), the barycentric coordinates of B,C,D. Weights and reference gradients follow the element connectivity.

## Import

```ts
import { tetraPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function tetraPoint(s: TetraMesh, index: number, coordinates: Vec): { rest: number[]; displacement: number[]; position: number[]; velocity: number[]; weights: number[]; gradients: Matrix; }
```

## See Also

[`tetraFaceForces`](tetraFaceForces.md) · [`TetraGeometry`](TetraGeometry.md) · [`tetraVolume`](tetraVolume.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/quadratic-tetra.ts#L322`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/quadratic-tetra.ts#L322)

<!-- END GENERATED -->
