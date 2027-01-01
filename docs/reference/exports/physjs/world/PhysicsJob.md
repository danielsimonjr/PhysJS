[PhysJS Reference](../../index.md) / [World](index.md) / PhysicsJob

# PhysicsJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L21)

**Usage**

```ts
type PhysicsJob
```

Work assigned to a parallel physics worker.

## Import

```ts
import type { PhysicsJob } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type PhysicsJob = IslandJob | CollisionJob;
```

## See Also

[`createParallelStepper`](createParallelStepper.md) · [`ParallelOptions`](ParallelOptions.md) · [`PhysicsResult`](PhysicsResult.md) · [`runPhysicsJob`](runPhysicsJob.md) · [`SolverReport`](SolverReport.md) · [`SolverWorker`](SolverWorker.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L21)

<!-- END GENERATED -->
