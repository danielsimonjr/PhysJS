[PhysJS Reference](../../index.md) / [World](index.md) / createParallelStepper

# createParallelStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:109`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/parallel.ts#L109)

**Usage**

```ts
createParallelStepper(workers, options)
```

Advance a private trial. Publish only once all worker results have been validated.

## Import

```ts
import { createParallelStepper } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createParallelStepper(workers: readonly SolverWorker[], options?: ParallelOptions): (world: World, dt: number, hooks?: StepHooks) => Promise<SolverReport>
```

## See Also

[`ParallelOptions`](ParallelOptions.md) · [`PhysicsJob`](PhysicsJob.md) · [`PhysicsResult`](PhysicsResult.md) · [`runPhysicsJob`](runPhysicsJob.md) · [`SolverReport`](SolverReport.md) · [`SolverWorker`](SolverWorker.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L109`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/parallel.ts#L109)

<!-- END GENERATED -->
