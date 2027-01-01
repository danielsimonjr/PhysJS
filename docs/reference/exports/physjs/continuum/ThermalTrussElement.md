[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalTrussElement

# ThermalTrussElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L65)

**Usage**

```ts
interface ThermalTrussElement
```

Two-node axial conducting bar.

## Import

```ts
import type { ThermalTrussElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalTrussElement
```

## Public Members

<a id="member-type"></a>
- `readonly type: "truss"` — *Unverified: no doc comment*
<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-area"></a>
- `readonly area: number` — Cross-sectional area, m².
<a id="member-conductivity"></a>
- `readonly conductivity: number` — Axial thermal conductivity, W/(m K).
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
- Source [`functions/src/continuum/thermal.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/thermal.ts#L65)

<!-- END GENERATED -->
