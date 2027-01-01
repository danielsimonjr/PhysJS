[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepThermoelastic

# stepThermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:556`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermoelastic.ts#L556)

**Usage**

```ts
stepThermoelastic(model, dt, options?)
```

Advance coupled thermoelasticity by `dt` seconds. Accepts either a bundled `Thermoelastic` / `SparseThermoelastic` model (reading its stored `coupling` and `absoluteTemperature` by default) or separate `(structure, thermal, dt, expansion, options?)`. Supports one-way staggered stepping (default) and Aitken-accelerated two-way Gough–Joule coupling, committing both mechanical and thermal states atomically only after full convergence.

## Import

```ts
import { stepThermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepThermoelastic(model: Thermoelastic | SparseThermoelastic, dt: number, options?: ThermoelasticStepOptions): ThermoelasticStepReport
function stepThermoelastic(s: Mechanical, t: Field, dt: number, expansion: ThermalExpansion, options?: ThermoelasticStepOptions): ThermoelasticStepReport
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L556`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermoelastic.ts#L556)

<!-- END GENERATED -->
