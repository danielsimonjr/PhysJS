[PhysJS Reference](../../index.md) / [World](index.md) / ParallelOptions

# ParallelOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L46)

**Usage**

```ts
interface ParallelOptions
```

Scheduling controls for a parallel solve.

## Import

```ts
import type { ParallelOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ParallelOptions
```

## Public Members

<a id="member-wasm"></a>
- `readonly wasm?: boolean` — Use the embedded AssemblyScript integrator on the caller.
<a id="member-minrows"></a>
- `readonly minRows?: number` — Use the local solver below this many constraint rows. Defaults to 0.
<a id="member-minpairs"></a>
- `readonly minPairs?: number` — Offload narrowphase at or above this many uncached pairs. Omit for local detection.
<a id="member-timeoutms"></a>
- `readonly timeoutMs?: number` — Reject a stalled job after this many milliseconds. Defaults to 30 s.

## See Also

[`createParallelStepper`](createParallelStepper.md) · [`PhysicsJob`](PhysicsJob.md) · [`PhysicsResult`](PhysicsResult.md) · [`runPhysicsJob`](runPhysicsJob.md) · [`SolverReport`](SolverReport.md) · [`SolverWorker`](SolverWorker.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L46)

<!-- END GENERATED -->
