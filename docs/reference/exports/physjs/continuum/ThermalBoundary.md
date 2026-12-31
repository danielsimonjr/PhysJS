[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalBoundary

# ThermalBoundary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermal.ts#L44)

**Usage**

```ts
interface ThermalBoundary
```

One exterior triangle, with inward-positive heat flux and optional heat transfer to a fluid.

## Import

```ts
import type { ThermalBoundary } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalBoundary
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-flux"></a>
- `readonly flux?: number` — Prescribed heat flux in W/m², independent of convection.
<a id="member-convection"></a>
- `readonly convection?: number` — Heat transfer coefficient in W/(m² K). Requires ambient.
<a id="member-ambient"></a>
- `readonly ambient?: number` — *Unverified: no doc comment*

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermal.ts#L44)

<!-- END GENERATED -->
