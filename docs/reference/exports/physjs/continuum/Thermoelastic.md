[PhysJS Reference](../../index.md) / [Continuum](index.md) / Thermoelastic

# Thermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:95`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L95)

**Usage**

```ts
interface Thermoelastic
```

Coupled dense thermoelastic model.

## Import

```ts
import type { Thermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Thermoelastic
```

## Public Members

<a id="member-type"></a>
- `readonly type: "thermoelastic"` — *Unverified: no doc comment*
<a id="member-structure"></a>
- `readonly structure: Structure` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal: Thermal` — *Unverified: no doc comment*
<a id="member-expansion"></a>
- `readonly expansion: ThermalExpansion` — *Unverified: no doc comment*
<a id="member-coupling"></a>
- `readonly coupling: "one-way" | "two-way"` — *Unverified: no doc comment*
<a id="member-absolutetemperature"></a>
- `readonly absoluteTemperature?: number | readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L95`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L95)

<!-- END GENERATED -->
