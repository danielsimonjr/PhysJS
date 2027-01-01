[PhysJS Reference](../../index.md) / [Continuum](index.md) / FpmPlasticStation

# FpmPlasticStation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/beam-fpm-stations.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-fpm-stations.ts#L25)

**Usage**

```ts
interface FpmPlasticStation
```

Trial return at a material station, before any global state transfer.

## Import

```ts
import type { FpmPlasticStation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FpmPlasticStation
```

## Public Members

<a id="member-t"></a>
- `readonly t: number` — Fraction of reference length and weight in metres.
<a id="member-weight"></a>
- `readonly weight: number` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `readonly strain: number[]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `readonly stress: number[]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `readonly elasticStrain: number[]` — Six generalized elastic deformations, force-equivalent for fiber sections.
<a id="member-fibers"></a>
- `readonly fibers?: CosseratFiber[]` — Individual material responses in triangle then quadrature order.
<a id="member-increment"></a>
- `readonly increment: number[]` — *Unverified: no doc comment*
<a id="member-tangent"></a>
- `readonly tangent: number[]` — Diagonal of the algorithmic stress derivative.
<a id="member-tangentmatrix"></a>
- `readonly tangentMatrix?: number[][]` — Full algorithmic derivative for a matrix-based section.
<a id="member-elastic"></a>
- `readonly elastic: number` — *Unverified: no doc comment*
<a id="member-shearelastic"></a>
- `readonly shearElastic?: number` — Stored XY and XZ shear energy, including twist, for finite fibers.
<a id="member-hardening"></a>
- `readonly hardening: number` — *Unverified: no doc comment*
<a id="member-dissipated"></a>
- `readonly dissipated: number` — Irreversible energy increment relative to the supplied history.
<a id="member-dissipation"></a>
- `readonly dissipation: number` — Total irreversible energy over the loading history, including this trial.
<a id="member-plasticstrain"></a>
- `readonly plasticStrain: readonly number[]` — *Unverified: no doc comment*
<a id="member-accumulated"></a>
- `readonly accumulated: readonly number[]` — *Unverified: no doc comment*

## See Also

[`FpmPlasticLaw`](FpmPlasticLaw.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/beam-fpm-stations.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/beam-fpm-stations.ts#L25)

<!-- END GENERATED -->
