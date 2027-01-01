[PhysJS Reference](../../index.md) / [Continuum](index.md) / solveThermoelastic

# solveThermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:460`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L460)

**Usage**

```ts
solveThermoelastic(s, t, expansion, options?)
```

Structural equilibrium at the current temperature with external and expansion loads.

## Import

```ts
import { solveThermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function solveThermoelastic(s: Mechanical, t: Field, expansion: ThermalExpansion, options?: SparseSolverOptions): { thermalLoad: Float64Array<ArrayBufferLike>; linear: SparseSolveReport; } | { linear?: never; thermalLoad: Float64Array<ArrayBufferLike>; }
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L460`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L460)

<!-- END GENERATED -->
