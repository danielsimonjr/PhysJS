[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermoelasticStress

# thermoelasticStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:448`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L448)

**Usage**

```ts
thermoelasticStress(s, t, index, expansion, coordinates?)
```

Total strain, elastic strain and stress with local thermal eigenstrain removed for a 3D solid element.

## Import

```ts
import { thermoelasticStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermoelasticStress(s: Mechanical, t: Field, index: number, expansion: ThermalExpansion, coordinates?: readonly number[]): ThermoelasticContinuumStress
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L448`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L448)

<!-- END GENERATED -->
