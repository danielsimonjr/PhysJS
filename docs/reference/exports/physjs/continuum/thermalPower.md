[PhysJS Reference](../../index.md) / [Continuum](index.md) / thermalPower

# thermalPower

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:271`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermal.ts#L271)

**Usage**

```ts
thermalPower(s)
```

Nodal heat input (W) before storage and temperature constraints.

## Import

```ts
import { thermalPower } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function thermalPower(s: System): { applied: Float64Array<ArrayBufferLike>; convection: Float64Array<ArrayBufferLike>; internal: Float64Array<ArrayBufferLike>; }
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepSparseThermal`](stepSparseThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L271`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermal.ts#L271)

<!-- END GENERATED -->
