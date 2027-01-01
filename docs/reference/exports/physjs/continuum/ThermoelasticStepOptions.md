[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermoelasticStepOptions

# ThermoelasticStepOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L41)

**Usage**

```ts
interface ThermoelasticStepOptions
```

One-way or two-way (Gough–Joule) thermoelastic step options.

## Import

```ts
import type { ThermoelasticStepOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermoelasticStepOptions
```

## Public Members

<a id="member-thermal"></a>
- `readonly thermal?: SparseSolverOptions` — *Unverified: no doc comment*
<a id="member-structure"></a>
- `readonly structure?: SparseSolverOptions` — *Unverified: no doc comment*
<a id="member-thermalintegrator"></a>
- `readonly thermalIntegrator?: ThermalIntegrator` — *Unverified: no doc comment*
<a id="member-structureintegrator"></a>
- `readonly structureIntegrator?: StructureIntegrator` — *Unverified: no doc comment*
<a id="member-coupling"></a>
- `readonly coupling?: "one-way" | "two-way"` — *Unverified: no doc comment*
<a id="member-absolutetemperature"></a>
- `readonly absoluteTemperature?: number | readonly number[]` — Reference absolute temperature in K (finite, > 0). Required whenever two-way coupling is used.
<a id="member-maxcouplingiterations"></a>
- `readonly maxCouplingIterations?: number` — *Unverified: no doc comment*
<a id="member-couplingtolerance"></a>
- `readonly couplingTolerance?: number` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L41)

<!-- END GENERATED -->
