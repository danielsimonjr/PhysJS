[PhysJS Reference](../../index.md) / [Continuum](index.md) / ThermalElement

# ThermalElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:81`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermal.ts#L81)

**Usage**

```ts
type ThermalElement
```

Tetrahedral, hexahedral or axial bar thermal element. Omitting `type` selects a 4-node tetrahedron.

## Import

```ts
import type { ThermalElement } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type ThermalElement = ThermalTetraElement | ThermalHexaElement | ThermalTrussElement;
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L81`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/thermal.ts#L81)

<!-- END GENERATED -->
