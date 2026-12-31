[PhysJS Reference](../../index.md) / [Continuum](index.md) / spatialBeamSection

# spatialBeamSection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/spatial-beam.ts:873`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-beam.ts#L873)

**Usage**

```ts
spatialBeamSection(s, element, t)
```

Sample the section relative to its corotating chord. The world position includes the interpolated transverse deflection. Use the member end actions for the full finite-rotation forces and moments at the nodes. On a spline, element indexes the compiled span. Plastic sections require a Gauss coordinate. Use spatialBeamSplineFrame for arbitrary points.

## Import

```ts
import { spatialBeamSection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function spatialBeamSection(s: Model, element: number, t: number): BeamSectionResult & { cosserat?: CosseratResponse; fpm?: FpmPlasticStation; axes?: number[][]; }
```

## See Also

[`createSparseSpatialBeam`](createSparseSpatialBeam.md) · [`createSpatialBeam`](createSpatialBeam.md) · [`solveSparseSpatialBeam`](solveSparseSpatialBeam.md) · [`solveSpatialBeam`](solveSpatialBeam.md) · [`SparseSpatialBeam`](SparseSpatialBeam.md) · [`sparseSpatialBeamResponse`](sparseSpatialBeamResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/spatial-beam.ts#L873`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/spatial-beam.ts#L873)

<!-- END GENERATED -->
