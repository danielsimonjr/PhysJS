[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalHexaElement

# ThermalHexaElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:49`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermal.ts#L49)

**Usage**

```ts
interface ThermalHexaElement
```

Eight- or twenty-node brick with constant material properties in the reference configuration.

## Import

```ts
import type { ThermalHexaElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalHexaElement
```

## Public Members

<a id="member-type"></a>
- `readonly type: "hexa"` — *Unverified: no doc comment*
<a id="member-order"></a>
- `readonly order?: 1 | 2` — *Unverified: no doc comment*
<a id="member-integration"></a>
- `readonly integration?: "full" | "reduced"` — *Unverified: no doc comment*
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
- Source [`functions/src/continuum/thermal.ts#L49`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/thermal.ts#L49)

<!-- END GENERATED -->
