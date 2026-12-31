[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalElement

# ThermalElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:31`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/thermal.ts#L31)

**Usage**

```ts
interface ThermalElement
```

Four-node tetrahedron with constant properties in the reference configuration.

## Import

```ts
import type { ThermalElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalElement
```

## Public Members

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
- Source [`functions/src/continuum/thermal.ts#L31`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/thermal.ts#L31)

<!-- END GENERATED -->
