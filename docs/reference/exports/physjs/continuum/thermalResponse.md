[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalResponse

# thermalResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:379`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L379)

**Usage**

```ts
thermalResponse(s, index, coordinates?)
```

Temperature, gradient and Fourier heat flux in the element at parametric coordinates (centroid by default).

## Import

```ts
import { thermalResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermalResponse(s: System, index: number, coordinates?: number | readonly number[]): { temperature: number; gradient: number[]; flux: number[]; }
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L379`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L379)

<!-- END GENERATED -->
