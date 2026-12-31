[PhysJS Reference](../../index.md) / [Continuum](index.md) / tetraPoint

# tetraPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/quadratic-tetra.ts:320`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/quadratic-tetra.ts#L320)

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
function tetraPoint(s: TetraMesh, index: number, coordinates: Vec): { rest: number[]; displacement: number[]; position: number[]; velocity: number[]; weights: number[]; gradients: readonly (readonly number[])[]; }
```

## See Also

[`tetraFaceForces`](tetraFaceForces.md) · [`TetraGeometry`](TetraGeometry.md) · [`tetraVolume`](tetraVolume.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/quadratic-tetra.ts#L320`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/quadratic-tetra.ts#L320)

<!-- END GENERATED -->
