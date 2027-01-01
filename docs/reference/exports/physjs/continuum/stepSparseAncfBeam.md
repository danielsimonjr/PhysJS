[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseAncfBeam

# stepSparseAncfBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-beam.ts:346`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L346)

**Usage**

```ts
stepSparseAncfBeam(s, dt, options?)
```

Sparse LU backward Euler with consistent director inertia.

## Import

```ts
import { stepSparseAncfBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseAncfBeam(s: SparseAncfBeam, dt: number, options?: SparseSpatialSolverOptions): { linear: SpatialLinearReport[]; iterations: number; backtracks: number; residual: number; }
```

## See Also

[`AncfBeam`](AncfBeam.md) · [`AncfBeamInput`](AncfBeamInput.md) · [`ancfBeamLayerPoint`](ancfBeamLayerPoint.md) · [`ancfBeamModes`](ancfBeamModes.md) · [`ancfBeamMoment`](ancfBeamMoment.md) · [`AncfBeamNode`](AncfBeamNode.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-beam.ts#L346`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-beam.ts#L346)

<!-- END GENERATED -->
