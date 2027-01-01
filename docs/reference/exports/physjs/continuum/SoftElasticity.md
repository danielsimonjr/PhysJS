[PhysJS Reference](../../index.md) / [Continuum](index.md) / SoftElasticity

# SoftElasticity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-elastic.ts:13`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-elastic.ts#L13)

**Usage**

```ts
interface SoftElasticity
```

Implicit isotropic elasticity on triangles and tetrahedra.

## Import

```ts
import type { SoftElasticity } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SoftElasticity
```

## Public Members

<a id="member-model"></a>
- `readonly model?: "corotational" | "neo-hookean"` — Rotating linear law (default) or stable neo-Hookean response through inversion.
<a id="member-youngmodulus"></a>
- `readonly youngModulus: number` — Young's modulus in Pa. Planar triangles have unit thickness.
<a id="member-poissonratio"></a>
- `readonly poissonRatio?: number` — Plane strain in two dimensions. Default 0.3.
<a id="member-stiffnessdamping"></a>
- `readonly stiffnessDamping?: number` — Stiffness-proportional damping coefficient, in seconds.
<a id="member-elasticdampingratio"></a>
- `readonly elasticDampingRatio?: number` — Damping ratio using the mean frequency of mobile strain modes.
<a id="member-deformationdamping"></a>
- `readonly deformationDamping?: number` — Exponential decay of the nonrigid velocity in reciprocal seconds.
<a id="member-plasticyield"></a>
- `readonly plasticYield?: number` — Deviatoric stretch threshold for isochoric flow. Zero disables flow.
<a id="member-plasticcreep"></a>
- `readonly plasticCreep?: number` — Fractional relaxation per second.
<a id="member-plasticmax"></a>
- `readonly plasticMax?: number` — Cap on the Frobenius norm of the accumulated plastic increment before volume correction.
<a id="member-maxdensedofs"></a>
- `readonly maxDenseDofs?: number` — Use a sparse preconditioned conjugate gradient solve above this number of free coordinates.
<a id="member-maxiterations"></a>
- `readonly maxIterations?: number` — Maximum sparse iterations per sweep.
<a id="member-tolerance"></a>
- `readonly tolerance?: number` — Relative residual for the iterative solve.

## See Also

[`setSoftElasticity`](setSoftElasticity.md) · [`softCellResponse`](softCellResponse.md) · [`SoftElasticReport`](SoftElasticReport.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-elastic.ts#L13`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/soft-elastic.ts#L13)

<!-- END GENERATED -->
