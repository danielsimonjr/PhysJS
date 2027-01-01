[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalBoundary

# ThermalBoundary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermal.ts#L84)

**Usage**

```ts
interface ThermalBoundary
```

One exterior face (3/6-node triangle, 4/8-node quad) or 1-node truss end cap.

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
<a id="member-area"></a>
- `readonly area?: number` — Cross-sectional area in m² for 1-node truss end boundaries.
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
- Source [`functions/src/continuum/thermal.ts#L84`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermal.ts#L84)

<!-- END GENERATED -->
