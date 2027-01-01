[PhysJS Reference](../../index.md) / [Continuum](index.md) / tetraFaceForces

# tetraFaceForces

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/quadratic-tetra.ts:359`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/quadratic-tetra.ts#L359)

**Usage**

```ts
tetraFaceForces(s, index, opposite, traction)
```

Equivalent nodal forces in element order (xyz triples) on the reference face opposite the given local corner. Positive pressure points inward. A traction vector specifies force per reference area in world coordinates. A callback receives the interpolated reference position in metres. The returned dead loads are independent of the current displacement.

## Import

```ts
import { tetraFaceForces } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function tetraFaceForces(s: TetraMesh, index: number, opposite: number, traction: number | Vec | ((position: Vec) => number | Vec)): Float64Array
```

## See Also

[`TetraGeometry`](TetraGeometry.md) · [`tetraPoint`](tetraPoint.md) · [`tetraVolume`](tetraVolume.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/quadratic-tetra.ts#L359`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/quadratic-tetra.ts#L359)

<!-- END GENERATED -->
