[PhysJS Reference](../../index.md) / [World](index.md) / runPhysicsJob

# runPhysicsJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/parallel.ts#L26)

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
- Source [`functions/src/world/parallel.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/parallel.ts#L26)

<!-- END GENERATED -->
