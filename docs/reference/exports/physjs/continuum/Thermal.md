[PhysJS Reference](../../index.md) / [Continuum](index.md) / Thermal

# Thermal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:108`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermal.ts#L108)

**Usage**

```ts
interface Thermal
```

Dense heat-conduction system. Geometry, matrices and topology stay fixed.

## Import

```ts
import type { Thermal } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Thermal
```

## Public Members

<a id="member-type"></a>
- `readonly type: "thermal"` — *Unverified: no doc comment*
<a id="member-rest"></a>
- `readonly rest: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly ScalarElementData[]` — *Unverified: no doc comment*
<a id="member-boundaries"></a>
- `readonly boundaries: readonly ScalarBoundaryData[]` — *Unverified: no doc comment*
<a id="member-free"></a>
- `readonly free: readonly number[]` — *Unverified: no doc comment*
<a id="member-steadysupported"></a>
- `readonly steadySupported: boolean` — False if any connected component lacks a fixed node or convective surface.
<a id="member-conductance"></a>
- `readonly conductance: Matrix` — Includes surface heat transfer.
<a id="member-capacitymatrix"></a>
- `readonly capacityMatrix: Matrix` — *Unverified: no doc comment*
<a id="member-capacity"></a>
- `readonly capacity: Float64Array<ArrayBufferLike>` — Capacity row sums in J/K, including concentrated capacities.
<a id="member-temperature"></a>
- `readonly temperature: Float64Array<ArrayBufferLike>` — *Unverified: no doc comment*
<a id="member-prescribed"></a>
- `readonly prescribed: Float64Array<ArrayBufferLike>` — Target temperatures on fixed nodes. Leave free entries at zero.
<a id="member-load"></a>
- `readonly load: Float64Array<ArrayBufferLike>` — Mutable input powers, W per node.
<a id="member-generation"></a>
- `readonly generation: Float64Array<ArrayBufferLike>` — Mutable volumetric generation, W/m³ per element.
<a id="member-flux"></a>
- `readonly flux: Float64Array<ArrayBufferLike>` — Mutable inward fluxes, W/m² per declared boundary.
<a id="member-ambient"></a>
- `readonly ambient: Float64Array<ArrayBufferLike>` — Mutable ambient temperatures per declared boundary.
<a id="member-rate"></a>
- `readonly rate: Float64Array<ArrayBufferLike>` — Average temperature rates over the last step, K/s.
<a id="member-reaction"></a>
- `readonly reaction: Float64Array<ArrayBufferLike>` — Heat input by temperature constraints in W, zero on free nodes.
<a id="member-time"></a>
- `time: number` — *Unverified: no doc comment*

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L108`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermal.ts#L108)

<!-- END GENERATED -->
