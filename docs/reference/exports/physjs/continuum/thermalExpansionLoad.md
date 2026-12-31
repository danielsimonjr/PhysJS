[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalExpansionLoad

# thermalExpansionLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermoelastic.ts#L58)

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

[`solveThermoelastic`](solveThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermoelasticStress`](thermoelasticStress.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermoelastic.ts#L58)

<!-- END GENERATED -->
