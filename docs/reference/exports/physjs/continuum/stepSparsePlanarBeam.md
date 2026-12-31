[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparsePlanarBeam

# stepSparsePlanarBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:445`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/planar-beam.ts#L445)

**Usage**

```ts
stepSparsePlanarBeam(s, dt, options)
```

Backward Euler with sparse LU and lumped translational and rotary inertia.

## Import

```ts
import { stepSparsePlanarBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparsePlanarBeam(s: SparsePlanarBeam, dt: number, options?: SparsePlanarBeamSolverOptions): SparsePlanarBeamSolveResult
```

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L445`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/planar-beam.ts#L445)

<!-- END GENERATED -->
