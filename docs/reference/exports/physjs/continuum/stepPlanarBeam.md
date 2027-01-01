[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepPlanarBeam

# stepPlanarBeam

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/planar-beam.ts:426`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/planar-beam.ts#L426)

**Usage**

```ts
stepPlanarBeam(s, dt, options?)
```

Backward Euler with diagonal mass and nodal rotary inertia.

## Import

```ts
import { stepPlanarBeam } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepPlanarBeam(s: PlanarBeam, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`createPlanarBeam`](createPlanarBeam.md) · [`createSparsePlanarBeam`](createSparsePlanarBeam.md) · [`PlanarBeam`](PlanarBeam.md) · [`PlanarBeamElement`](PlanarBeamElement.md) · [`PlanarBeamNode`](PlanarBeamNode.md) · [`PlanarBeamOptions`](PlanarBeamOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/planar-beam.ts#L426`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/planar-beam.ts#L426)

<!-- END GENERATED -->
