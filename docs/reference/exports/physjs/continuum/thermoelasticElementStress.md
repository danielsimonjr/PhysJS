[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermoelasticElementStress

# thermoelasticElementStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:344`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L344)

**Usage**

```ts
thermoelasticElementStress(s, t, index, expansion, coordinates?)
```

Total strain, elastic strain and stress with local thermal eigenstrain removed across any element family (`truss`, `tetra` order 1/2, or `hexa` order 1/2).

## Import

```ts
import { thermoelasticElementStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermoelasticElementStress(s: Mechanical, t: Field, index: number, expansion: ThermalExpansion, coordinates?: number | readonly number[]): ThermoelasticElementStress
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L344`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L344)

<!-- END GENERATED -->
