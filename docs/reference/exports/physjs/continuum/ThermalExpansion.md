[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalExpansion

# ThermalExpansion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L34)

**Usage**

```ts
interface ThermalExpansion
```

Isotropic coefficients and stress-free temperatures. Arrays follow element order.

## Import

```ts
import type { ThermalExpansion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalExpansion
```

## Public Members

<a id="member-coefficient"></a>
- `readonly coefficient: number | readonly number[]` — Linear coefficient in 1/K.
<a id="member-referencetemperature"></a>
- `readonly referenceTemperature: number | readonly number[]` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermoelastic.ts#L34)

<!-- END GENERATED -->
