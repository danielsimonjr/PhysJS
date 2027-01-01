[PhysJS Reference](../../index.md) / [World](index.md) / SolverReport

# SolverReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/parallel.ts#L58)

**Usage**

```ts
interface SolverReport
```

Measurements from the constraint solver.

## Import

```ts
import type { SolverReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface SolverReport
```

## Public Members

<a id="member-islands"></a>
- `readonly islands: number` — Independent groups with at least one velocity constraint.
<a id="member-rows"></a>
- `readonly rows: number` — Projected rows per solver iteration.
<a id="member-jobs"></a>
- `readonly jobs: number` — Worker messages for constraint solving. Zero for a local solve.
<a id="member-collisionjobs"></a>
- `readonly collisionJobs: number` — Worker messages for contact generation.

## See Also

[`createParallelStepper`](createParallelStepper.md) · [`ParallelOptions`](ParallelOptions.md) · [`PhysicsJob`](PhysicsJob.md) · [`PhysicsResult`](PhysicsResult.md) · [`runPhysicsJob`](runPhysicsJob.md) · [`SolverWorker`](SolverWorker.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/parallel.ts#L58)

<!-- END GENERATED -->
