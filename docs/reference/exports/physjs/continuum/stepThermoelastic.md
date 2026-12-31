[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepThermoelastic

# stepThermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:114`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermoelastic.ts#L114)

**Usage**

```ts
stepThermoelastic(s, t, dt, expansion, options)
```

One-way backward Euler step. Commit both states only after both solves converge.

## Import

```ts
import { stepThermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepThermoelastic(s: Mechanical, t: Field, dt: number, expansion: ThermalExpansion, options?: { readonly thermal?: SparseSolverOptions; readonly structure?: SparseSolverOptions; }): { linear: SparseSolveReport; thermal: ThermalReport; thermalLoad: Float64Array<ArrayBufferLike>; }
```

## See Also

[`solveThermoelastic`](solveThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md) · [`thermoelasticStress`](thermoelasticStress.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L114`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermoelastic.ts#L114)

<!-- END GENERATED -->
