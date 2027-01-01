[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalNode

# ThermalNode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermal.ts#L22)

**Usage**

```ts
interface ThermalNode
```

Temperature in K or °C. Use one scale consistently throughout the simulation; two-way thermoelastic coupling requires `absoluteTemperature` in K.

## Import

```ts
import type { ThermalNode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalNode
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-temperature"></a>
- `readonly temperature: number` — *Unverified: no doc comment*
<a id="member-fixed"></a>
- `readonly fixed?: boolean` — Hold this node at a specified temperature, initially temperature.
<a id="member-load"></a>
- `readonly load?: number` — Concentrated input power in W. Negative values extract heat.
<a id="member-capacity"></a>
- `readonly capacity?: number` — Extra lumped heat capacity in J/K.

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L22`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/thermal.ts#L22)

<!-- END GENERATED -->
