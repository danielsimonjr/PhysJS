[PhysJS Reference](../../index.md) / [Continuum](index.md) / solidStressAt

# solidStressAt

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/solid.ts:444`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L444)

**Usage**

```ts
solidStressAt(s, index, coordinates, displacement?)
```

Stress and deformation at the barycentric coordinates of B,C,D for a tetrahedron or at natural coordinates (r,s,t) in [−1,1]³ for a brick.

## Import

```ts
import { solidStressAt } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solidStressAt(s: Solid | SparseSolid, index: number, coordinates: readonly number[], displacement?: Float64Array): ({ type: 'tetra'; } | { type: 'hexa'; }) & { jacobian: number; deformation: number[][]; piola: number[][]; stress: number[][]; corotational?: CorotationalStress; enhancement?: HexaStrainResult; mooneyRivlin?: MooneyRivlinResponse; }
```

## See Also

[`chronoHexaEASForces`](chronoHexaEASForces.md) · [`createSolid`](createSolid.md) · [`createSparseSolid`](createSparseSolid.md) · [`Solid`](Solid.md) · [`SolidCorotation`](SolidCorotation.md) · [`SolidElementResponse`](SolidElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/solid.ts#L444`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/solid.ts#L444)

<!-- END GENERATED -->
