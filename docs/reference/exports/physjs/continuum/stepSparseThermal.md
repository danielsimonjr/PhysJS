[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepSparseThermal

# stepSparseThermal

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/thermal.ts:574`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L574)

**Usage**

```ts
stepSparseThermal(s, dt, method?, options?)
```

Advance sparse heat conduction by dt seconds. Failed solves leave the state unchanged.

## Import

```ts
import { stepSparseThermal } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepSparseThermal(s: SparseThermal, dt: number, method?: ThermalIntegrator, options?: SparseSolverOptions): ThermalReport
```

## See Also

[`createSparseThermal`](createSparseThermal.md) · [`createThermal`](createThermal.md) · [`solveSparseThermal`](solveSparseThermal.md) · [`solveThermal`](solveThermal.md) · [`SparseThermal`](SparseThermal.md) · [`stepThermal`](stepThermal.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/thermal.ts#L574`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/thermal.ts#L574)

<!-- END GENERATED -->
