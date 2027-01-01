[PhysJS Reference](../../index.md) / [Continuum](index.md) / SolidElementResponse

# SolidElementResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:171`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/solid.ts#L171)

**Usage**

```ts
type SolidElementResponse
```

Local response at the parametric center of one solid element.

## Import

```ts
import type { SolidElementResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SolidElementResponse =
  | { type: 'truss'; strain: number; stress: number; force: number }
  | (({ type: 'tetra' } | { type: 'hexa' }) & {
      /** Current volume divided by reference volume. */
      jacobian: number;
      /** Deformation gradient F. */
      deformation: number[][];
      /** First Piola–Kirchhoff stress in Pa. In the Chrono 10 element frame, rotated local stress. */
      piola: number[][];
      /** Cauchy stress in Pa. The Chrono 10 nominal stress push-forward can be nonsymmetric. */
      stress: number[][];
      /** Local frame and stress for the corotational material. */
      corotational?: CorotationalStress;
      enhancement?: HexaStrainResult;
      mooneyRivlin?: MooneyRivlinResponse;
    });
```

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidMaterial`](SolidMaterial.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L171`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/solid.ts#L171)

<!-- END GENERATED -->
