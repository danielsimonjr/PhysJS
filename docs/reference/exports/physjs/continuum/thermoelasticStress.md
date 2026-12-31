[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermoelasticStress

# thermoelasticStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermoelastic.ts#L75)

**Usage**

```ts
thermoelasticStress(s, t, index, expansion, coordinates)
```

Total strain, elastic strain and stress with local thermal eigenstrain removed.

## Import

```ts
import { thermoelasticStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermoelasticStress(s: Mechanical, t: Field, index: number, expansion: ThermalExpansion, coordinates?: readonly number[]): { elasticStrain: number[][]; thermalStrain: number; vonMises: number; enhancement: HexaStrainResult; type: "tetra"; strain: number[][]; stress: number[][]; }
```

## See Also

[`solveThermoelastic`](solveThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermoelastic.ts#L75)

<!-- END GENERATED -->
