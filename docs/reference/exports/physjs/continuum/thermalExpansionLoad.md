[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalExpansionLoad

# thermalExpansionLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermoelastic.ts#L58)

**Usage**

```ts
thermalExpansionLoad(s, t, expansion)
```

Equivalent nodal expansion forces in N. Leaves the structural load vector untouched.

## Import

```ts
import { thermalExpansionLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function thermalExpansionLoad(s: Mechanical, t: Field, expansion: ThermalExpansion): Float64Array
```

## See Also

[`solveThermoelastic`](solveThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermoelasticStress`](thermoelasticStress.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermoelastic.ts#L58)

<!-- END GENERATED -->
