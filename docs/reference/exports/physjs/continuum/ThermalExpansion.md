[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalExpansion

# ThermalExpansion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/thermoelastic.ts#L16)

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

[`solveThermoelastic`](solveThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`thermalExpansionLoad`](thermalExpansionLoad.md) · [`thermoelasticStress`](thermoelasticStress.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/thermoelastic.ts#L16)

<!-- END GENERATED -->
