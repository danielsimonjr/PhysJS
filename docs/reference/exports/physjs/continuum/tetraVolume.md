[PhysJS Reference](../../index.md) / [Continuum](index.md) / tetraVolume

# tetraVolume

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/quadratic-tetra.ts:295`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/quadratic-tetra.ts#L295)

**Usage**

```ts
tetraVolume(s, index, displacement?)
```

Physical volume in m³ for the current or trial displacement, integrating the complete determinant and rejecting folded configurations.

## Import

```ts
import { tetraVolume } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function tetraVolume(s: TetraMesh, index: number, displacement?: Float64Array): number
```

## See Also

[`tetraFaceForces`](tetraFaceForces.md) · [`TetraGeometry`](TetraGeometry.md) · [`tetraPoint`](tetraPoint.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/quadratic-tetra.ts#L295`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/quadratic-tetra.ts#L295)

<!-- END GENERATED -->
