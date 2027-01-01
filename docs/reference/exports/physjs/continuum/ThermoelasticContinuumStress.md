[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermoelasticContinuumStress

# ThermoelasticContinuumStress

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:82`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermoelastic.ts#L82)

**Usage**

```ts
interface ThermoelasticContinuumStress
```

Total strain, elastic strain and Cauchy stress with local thermal eigenstrain removed for a 3D continuum element.

## Import

```ts
import type { ThermoelasticContinuumStress } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermoelasticContinuumStress
```

## Public Members

<a id="member-type"></a>
- `readonly type: "tetra" | "hexa"` — *Unverified: no doc comment*
<a id="member-strain"></a>
- `readonly strain: number[][]` — *Unverified: no doc comment*
<a id="member-elasticstrain"></a>
- `readonly elasticStrain: number[][]` — *Unverified: no doc comment*
<a id="member-stress"></a>
- `readonly stress: number[][]` — *Unverified: no doc comment*
<a id="member-thermalstrain"></a>
- `readonly thermalStrain: number` — *Unverified: no doc comment*
<a id="member-vonmises"></a>
- `readonly vonMises: number` — *Unverified: no doc comment*

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L82`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermoelastic.ts#L82)

<!-- END GENERATED -->
