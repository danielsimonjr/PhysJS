[PhysJS Reference](../../index.md) / [World](index.md) / runPhysicsJob

# runPhysicsJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/parallel.ts#L25)

**Usage**

```ts
runPhysicsJob(job)
```

Worker entry point for both contact generation and constraint sweeps.

## Import

```ts
import { runPhysicsJob } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function runPhysicsJob(job: PhysicsJob): PhysicsResult
```

## See Also

[`createParallelStepper`](createParallelStepper.md) · [`ParallelOptions`](ParallelOptions.md) · [`PhysicsJob`](PhysicsJob.md) · [`PhysicsResult`](PhysicsResult.md) · [`SolverReport`](SolverReport.md) · [`SolverWorker`](SolverWorker.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/parallel.ts#L25)

<!-- END GENERATED -->
