[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalOptions

# ThermalOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:96`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermal.ts#L96)

**Usage**

```ts
interface ThermalOptions
```

Initial and boundary data for linear heat conduction.

## Import

```ts
import type { ThermalOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ThermalOptions
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly ThermalNode[]` — *Unverified: no doc comment*
<a id="member-elements"></a>
- `readonly elements: readonly ThermalElement[]` — *Unverified: no doc comment*
<a id="member-boundaries"></a>
- `readonly boundaries?: readonly ThermalBoundary[]` — *Unverified: no doc comment*
<a id="member-capacitymodel"></a>
- `readonly capacityModel?: "consistent" | "lumped"` — Defaults to `'lumped'` for linear-only meshes and `'consistent'` when any order-2 (`tet10`, `hex20`) element is present. Explicit `'lumped'` is rejected on order-2 meshes.

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L96`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/thermal.ts#L96)

<!-- END GENERATED -->
