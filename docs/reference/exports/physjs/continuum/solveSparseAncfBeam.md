[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveSparseAncfBeam

# solveSparseAncfBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:337`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L337)

**Usage**

```ts
solveSparseAncfBeam(s, options)
```

Sparse LU static equilibrium.

## Import

```ts
import { solveSparseAncfBeam } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function solveSparseAncfBeam(s: SparseAncfBeam, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L337`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-beam.ts#L337)

<!-- END GENERATED -->
