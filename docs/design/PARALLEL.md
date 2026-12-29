# Parallel collision detection and constraint solving

A solver island groups contact and joint rows that share a responsive dynamic body, directly or through other bodies. Two stacks on a common static or kinematic floor can be solved independently. A joint linking them combines the two groups. Sensors, sleeping bodies and rejected contacts create no velocity rows of their own.

Run `bun run build` at the repository root, then `node examples/parallel.mjs`. The [example](../../examples/parallel.mjs) uses two persistent [Node workers](../../examples/solver-worker.mjs) and compares each completed step against serial execution. Both sides import the same installed PhysJS release.

## Using a worker pool

```ts
import { createParallelStepper } from '@danielsimonjr/physjs';

const advance = createParallelStepper(workers, {
  wasm: true,
  minRows: 800,
  minPairs: 400,
  timeoutMs: 30000,
});
const result = await advance(world, 1 / 120, {
  profile: (sample) => console.log(sample),
});
console.log(result.islands, result.rows, result.jobs, result.collisionJobs);
```

Provide distinct dedicated workers that support Node message events or the standard Web Worker message API. Keep them alive across frames and terminate them when finished. The application owns worker creation and bundling. A browser module worker can use this handler with a bundler that resolves the package name.

```js
import { runPhysicsJob } from '@danielsimonjr/physjs';

self.onmessage = ({ data }) => {
  const result = runPhysicsJob(data);
  self.postMessage(result, [result.values.buffer]);
};
```

Only accept jobs from trusted application code. Messages contain a structured-clone graph with shared references between constraints and solver bodies. JSON would duplicate those references. Each job returns an ID and a transferable buffer containing either velocities and impulses or contact counts, normals and points.

## Parallel narrowphase

Set `minPairs` to send uncached candidate pairs to workers. The worker handler must use `runPhysicsJob` to accept both kinds of job. Omitting `minPairs` keeps contact generation local, so existing handlers using `solveIslandJob` continue to work. The pool needs at least two workers and at least two uncached pairs. Each batch contains a contiguous range of the sorted candidate pairs and the poses and geometry needed to test them. Shared colliders are cloned once within a batch. The caller validates counts, normals, points and depths, then merges worker results with cached contacts in candidate order. Filters, sensors, material overrides and callbacks run in their usual order regardless of worker timing.

The calling thread runs the broadphase, filters, warm starting, island assembly, reaction reporting, sleep, integration and event handling. The optional WASM kernel handles eligible integration phases. Workers execute the same ordered TypeScript constraint sweeps as a serial step. Largest islands are assigned first to the worker with the fewest rows so far. A single connected island stays together. Jobs can complete in any order. The caller commits impulses and velocities in the original row order.

The step uses a private copy. Do not mutate a world while its promise is pending. Overlapping advances on the same world are rejected. Worker errors, malformed results, timeouts and intervening edits prevent the trial state from replacing the live world. A successful commit replaces its nested stores, so retain handles instead of references to the old buffers. Keep filters and material callbacks pure. Post-solve and profiling callbacks run after commitment. Their own side effects cannot be rolled back.

## Profiling and contact recycling

A `profile` callback is also available on `step` and `createWasmStepper()`. It receives candidate pair and detected manifold counts, solved and persisted point counts, island and row counts, separate job counts for collisions and constraints and phase durations in milliseconds. `collisionMs` covers detection. `preparationMs` includes filtering, load integration, events and solver assembly. `solveMs` includes scheduling and message time. `integrationMs` covers readback, pose integration, sleeping and load reset. These durations exclude creating the parallel trial, verifying its source and running post-step callbacks. Profiles stay outside the snapshot.

Set `solver: { recycleContacts: true }` when creating a world to cache contact geometry between steps. A pair can reuse its manifold when the body poses and contact margin match exactly. Disabled or removed pairs drop out in the broadphase. The solver still checks filters, sensors and materials each step. The cache participates in replay. This setting increases snapshot size and is independent of impulse warm starting. `recycledManifolds` measures the number reused. Calls to `findContacts` always compute fresh geometry.

## Choosing a threshold

Run `node examples/benchmark-islands.mjs` on the target machine. Append `--collisions` to also dispatch narrowphase jobs. The [benchmark](../../examples/benchmark-islands.mjs) uses 12 solver iterations, checks serial and two-worker checksums on every step, discards three warmup steps and reports means over ten steps. These measurements are one Linux x86-64 run on Node 24.22.3 with a four-CPU quota. They describe this run only.

| Dynamic boxes | Stacks | Serial step (ms) | Two-worker step (ms) | Serial sweeps (ms) | Two-worker solve including scheduling (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 4 | 10.72 | 17.67 | 7.07 | 10.72 |
| 120 | 40 | 74.30 | 80.42 | 52.28 | 49.77 |
| 240 | 40 | 216.79 | 192.48 | 152.33 | 114.72 |

Copying state, serializing jobs and checking for edits cost time. The default `minRows` is zero. Below the selected threshold, with one worker or with fewer than two islands, the asynchronous stepper solves locally and still pays for trial isolation. For consistently small scenes use the synchronous stepper.


With `--collisions` on the same host under shared load, one 240-box run measured 32.50 ms for serial collision detection and 28.76 ms including worker scheduling. Full steps took 366.71 ms and 397.88 ms respectively. For the 12-box case, collision detection alone took 3.02 ms and 6.57 ms. All frame checksums agreed. Time both paths in the same run when setting thresholds.
