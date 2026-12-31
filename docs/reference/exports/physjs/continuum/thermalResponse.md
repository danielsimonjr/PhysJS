[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalResponse

# thermalResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:250`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermal.ts#L250)

**Usage**

```ts
thermalResponse(s, index)
```

Constant temperature gradient and Fourier heat flux in the element, in world axes.

## Import

```ts
import { thermalResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function thermalResponse(s: System, index: number): { temperature: number; gradient: number[]; flux: number[]; }
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L250`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/continuum/thermal.ts#L250)

<!-- END GENERATED -->
