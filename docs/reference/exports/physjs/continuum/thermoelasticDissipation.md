[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermoelasticDissipation

# thermoelasticDissipation

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermoelastic.ts:267`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermoelastic.ts#L267)

**Usage**

```ts
thermoelasticDissipation(s, t, velocity, expansion, absoluteTemperature)
```

Gough–Joule nodal thermal power in W: q_GJ = -T0 * L^T * v. Extension (positive volumetric/axial strain rate) cools materials with α > 0; compression heats them.

## Import

```ts
import { thermoelasticDissipation } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermoelasticDissipation(s: Mechanical, t: Field, velocity: Float64Array, expansion: ThermalExpansion, absoluteTemperature: number | readonly number[]): Float64Array
```

## See Also

[`createSparseThermoelastic`](createSparseThermoelastic.md) · [`createThermoelastic`](createThermoelastic.md) · [`solveThermoelastic`](solveThermoelastic.md) · [`SparseThermoelastic`](SparseThermoelastic.md) · [`stepThermoelastic`](stepThermoelastic.md) · [`ThermalExpansion`](ThermalExpansion.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermoelastic.ts#L267`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermoelastic.ts#L267)

<!-- END GENERATED -->
