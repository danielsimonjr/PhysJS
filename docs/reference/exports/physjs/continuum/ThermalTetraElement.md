[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalTetraElement

# ThermalTetraElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L34)

**Usage**

```ts
interface ThermalTetraElement
```

Four- or ten-node tetrahedron with constant material properties in the reference configuration.

## Import

```ts
import type { ThermalTetraElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalTetraElement
```

## Public Members

<a id="member-type"></a>
- `readonly type?: "tetra"` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order?: 1 | 2` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-conductivity"></a>
- `readonly conductivity: number | readonly (readonly number[])[]` — W/(m K). Scalar or symmetric positive definite 3×3 tensor in world axes.
<a id="member-density"></a>
- `readonly density: number` — kg/m³.
<a id="member-specificheat"></a>
- `readonly specificHeat: number` — J/(kg K).
<a id="member-generation"></a>
- `readonly generation?: number` — Volumetric heat input, W/m³.

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L34)

<!-- END GENERATED -->
