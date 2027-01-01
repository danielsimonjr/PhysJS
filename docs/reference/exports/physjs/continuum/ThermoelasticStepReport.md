[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermoelasticStepReport

# ThermoelasticStepReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:63`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermoelastic.ts#L63)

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
- Source [`functions/src/continuum/thermoelastic.ts#L63`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermoelastic.ts#L63)

<!-- END GENERATED -->
