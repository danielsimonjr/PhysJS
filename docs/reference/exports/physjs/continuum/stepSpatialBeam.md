[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSpatialBeam

# stepSpatialBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:839`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/spatial-beam.ts#L839)

**Usage**

```ts
stepSpatialBeam(s, dt, options)
```

Backward Euler with nodal or distributed inertia and full spatial increments.

## Import

```ts
import { stepSpatialBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSpatialBeam(s: SpatialBeam, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L839`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/spatial-beam.ts#L839)

<!-- END GENERATED -->
