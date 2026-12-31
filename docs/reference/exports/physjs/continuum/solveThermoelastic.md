[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveThermoelastic

# solveThermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermoelastic.ts#L99)

**Usage**

```ts
solveThermoelastic(s, t, expansion, options)
```

Structural equilibrium at the current temperature with external and expansion loads.

## Import

```ts
import { solveThermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveThermoelastic(s: Mechanical, t: Field, expansion: ThermalExpansion, options?: SparseSolverOptions): { thermalLoad: Float64Array<ArrayBufferLike>; linear: SparseSolveReport; } | { thermalLoad: Float64Array<ArrayBufferLike>; linear?: undefined; }
```

## See Also

[`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md) · [`thermoelasticStress`](thermoelasticStress.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L99`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/thermoelastic.ts#L99)

<!-- END GENERATED -->
