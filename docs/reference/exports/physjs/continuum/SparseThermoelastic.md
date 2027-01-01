[PhysJS Reference](../../index.md) / [Continuum](index.md) / SparseThermoelastic

# SparseThermoelastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:105`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L105)

**Usage**

```ts
interface SparseThermoelastic
```

Coupled sparse thermoelastic model.

## Import

```ts
import type { SparseThermoelastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SparseThermoelastic
```

## Public Members

<a id="member-type"></a>
- `readonly type: "sparse-thermoelastic"` — *Unverified: no doc comment*
<a id="member-structure"></a>
- `readonly structure: SparseStructure` — *Unverified: no doc comment*
<a id="member-thermal"></a>
- `readonly thermal: SparseThermal` — *Unverified: no doc comment*
<a id="member-expansion"></a>
- `readonly expansion: ThermalExpansion` — *Unverified: no doc comment*
<a id="member-coupling"></a>
- `readonly coupling: "one-way" | "two-way"` — *Unverified: no doc comment*
<a id="member-absolutetemperature"></a>
- `readonly absoluteTemperature?: number | readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L105`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L105)

<!-- END GENERATED -->
