[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseThermal

# stepSparseThermal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:448`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermal.ts#L448)

**Usage**

```ts
stepSparseThermal(s, dt, method, options)
```

Advance sparse heat conduction by dt seconds. Failed solves leave the state unchanged.

## Import

```ts
import { stepSparseThermal } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function stepSparseThermal(s: SparseThermal, dt: number, method?: ThermalIntegrator, options?: SparseSolverOptions): ThermalReport
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepThermal`](stepThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L448`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/thermal.ts#L448)

<!-- END GENERATED -->
