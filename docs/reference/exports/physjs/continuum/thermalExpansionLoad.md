[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalExpansionLoad

# thermalExpansionLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:254`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermoelastic.ts#L254)

**Usage**

```ts
thermalExpansionLoad(s, t, expansion)
```

Equivalent nodal expansion forces in N. Leaves the structural load vector untouched.

## Import

```ts
import { thermalExpansionLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermalExpansionLoad(s: Mechanical, t: Field, expansion: ThermalExpansion): Float64Array
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L254`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermoelastic.ts#L254)

<!-- END GENERATED -->
