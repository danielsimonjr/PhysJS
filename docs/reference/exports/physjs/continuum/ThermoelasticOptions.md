[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermoelasticOptions

# ThermoelasticOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermoelastic.ts#L54)

**Usage**

```ts
interface ThermoelasticOptions
```

Bundled options for scenario-backed dense or sparse thermoelastic models.

## Import

```ts
import type { ThermoelasticOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermoelasticOptions
```

## Public Members

<a id="member-structure"></a>
- `readonly structure: StructureOptions` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal: ThermalOptions` — *Unverified: no doc comment*
<a id="member-expansion"></a>
- `readonly expansion: ThermalExpansion` — *Unverified: no doc comment*
<a id="member-coupling"></a>
- `readonly coupling?: "one-way" | "two-way"` — *Unverified: no doc comment*
<a id="member-absolutetemperature"></a>
- `readonly absoluteTemperature?: number | readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermoelastic.ts#L54)

<!-- END GENERATED -->
