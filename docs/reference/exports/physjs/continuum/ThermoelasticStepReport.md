[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermoelasticStepReport

# ThermoelasticStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/thermoelastic.ts#L63)

**Usage**

```ts
interface ThermoelasticStepReport
```

Return payload of `stepThermoelastic`.

## Import

```ts
import type { ThermoelasticStepReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermoelasticStepReport
```

## Public Members

<a id="member-thermal"></a>
- `readonly thermal: ThermalReport` — *Unverified: no doc comment*
<a id="member-thermalload"></a>
- `readonly thermalLoad: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-linear"></a>
- `readonly linear?: SparseSolveReport` — *Unverified: no doc comment*
<a id="member-dissipation"></a>
- `readonly dissipation?: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-couplingiterations"></a>
- `readonly couplingIterations?: number` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/thermoelastic.ts#L63)

<!-- END GENERATED -->
