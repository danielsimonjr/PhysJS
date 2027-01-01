[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamInertia

# spatialBeamInertia

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:571`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-beam.ts#L571)

**Usage**

```ts
spatialBeamInertia(s, node)
```

Evaluate the world 6 × 6 inertia, momentum and kinetic energy at one node. Use spatialBeamMass for beams with a distributed inertia.

## Import

```ts
import { spatialBeamInertia } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamInertia(s: Model, node: number): SpatialBeamInertia
```

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L571`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/spatial-beam.ts#L571)

<!-- END GENERATED -->
