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

When [scene simplex caching](QUERY_INDEX.md#reusing-simplices-across-a-scene) is enabled, the caller includes the previous vertex indices for pending pairs. Each worker reprojects the vertices, checks support and returns counters and indices in nine additional doubles per candidate. The caller validates lengths, counts, padding, status, index bounds and the identity of reused hints before committing the step. A malformed reply discards the trial cache along with the rest of the trial. Keep the same PhysJS version on the caller and workers. With caching off the wire format stays unchanged.

## Profiling and contact recycling

A `profile` callback is also available on `step` and `createWasmStepper()`. It receives candidate pair and detected manifold counts, solved and persisted point counts, island and row counts, separate job counts for collisions and constraints and phase durations in milliseconds. `collisionMs` covers detection. `preparationMs` includes filtering, load integration, events and solver assembly. `solveMs` includes scheduling and message time. `integrationMs` covers readback, pose integration, sleeping and load reset. These durations exclude creating the parallel trial, verifying its source and running post-step callbacks. Profiles stay outside the snapshot.

Set `solver: { recycleContacts: true }` when creating a world to cache contact geometry between steps. A pair can reuse its manifold when the body poses and contact margin match exactly. Disabled or removed pairs drop out in the broadphase. The solver still checks filters, sensors and materials each step. The cache participates in replay. This setting increases snapshot size and is independent of impulse warm starting. `recycledManifolds` measures the number reused. Calls to `findContacts` always compute fresh geometry.

### Moving contacts

For small movements, set `solver: { contactRecycleDistance: 0.0035 }` at creation or call `setContactRecycleDistance(world, 0.0035)`. The unit is metres. A positive distance enables reuse unless `recycleContacts: false` is explicit at creation. Calling the setter with zero disables recycling and clears the cache. The constructor still supports exact-pose reuse with `recycleContacts: true` and no distance. `getContactRecycleDistance` returns the effective moving-pair threshold.

Use `setBodyContactRecycling(world, body, false)` to force a fresh test for a character or fast-moving part. This evicts existing entries immediately. `isBodyContactRecyclingEnabled(world, body)` reports the body flag independent of the global switch. The flag survives snapshots and is removed with the body.

The solver reconstructs the two surface points from their midpoint and signed depth. It moves each with its own body and projects their separation onto the average of the transported normals. The bound applies to both body origins in relative coordinates and to every pair of contact witnesses, measured from the last fresh test. Common translation or rotation does not consume that distance. The solver retests a pair if the relative orientation changes, a point leaves the contact margin, penetration increases, a depth is within collision tolerance of zero or tangential slip exceeds floating-point roundoff. Moving sensors and one-sided chain contacts always use fresh geometry. Transport approximates curved surfaces and changing features. Keep the distance small relative to the smallest shape feature.

### Box2D and Box3D comparison

The comparison uses the recycling controls in [Box2D 3.2.0](https://github.com/erincatto/box2d/blob/v3.2.0/src/physics_world.c) and [Box3D 0.1.0](https://github.com/erincatto/box3d/blob/v0.1.0/src/physics_world.c). Both native libraries returned a default of about 0.05 m. PhysJS leaves recycling off by default. Box body flags affect new contacts, whereas PhysJS applies changes to existing pairs too. The numerical acceptance rules differ. PhysJS only caches positive narrowphase results, including contacts within the speculative margin.

To reproduce [the measurements](../../functions/tests/fixtures/recycling.json), use two dynamic circles or spheres of radius 0.5 m and unit density with centres at x = 0 and 1 m. Set gravity and friction to zero, disable sleep and move only the second body at 0.144 m/s along +X. Step 12 times at 120 Hz with one substep. Record the X separation and `World_GetCounters().recycledContactCount` after every step. Start fresh worlds with the recycling threshold at zero, at 0.0035 m, and at 0.0035 m with recycling disabled on the second body before stepping.

At 0.0035 m both references fully refreshed the pair on steps 1, 4, 7 and 10, recycling it on the other eight steps. Both control runs recycled zero contacts. The [regression tests](../../functions/tests/reference-recycling.test.ts) compare the TypeScript and WASM counts to both captures and check X separation within 0.5 µm. They also check the analytical depths, contact begin and end events, common rotation, grazing slip, body removal and restart.

## Choosing a threshold

Run `node examples/benchmark-islands.mjs` on the target machine. Append `--collisions` to also dispatch narrowphase jobs. The [benchmark](../../examples/benchmark-islands.mjs) uses 12 solver iterations, checks serial and two-worker checksums on every step, discards three warmup steps and reports means over ten steps. These measurements are one Linux x86-64 run on Node 24.22.3 with a four-CPU quota. They describe this run only.

| Dynamic boxes | Stacks | Serial step (ms) | Two-worker step (ms) | Serial sweeps (ms) | Two-worker solve including scheduling (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 4 | 10.72 | 17.67 | 7.07 | 10.72 |
| 120 | 40 | 74.30 | 80.42 | 52.28 | 49.77 |
| 240 | 40 | 216.79 | 192.48 | 152.33 | 114.72 |

Copying state, serializing jobs and checking for edits cost time. The default `minRows` is zero. Below the selected threshold, with one worker or with fewer than two islands, the asynchronous stepper solves locally and still pays for trial isolation. For consistently small scenes use the synchronous stepper.


With `--collisions` on the same host under shared load, one 240-box run measured 32.50 ms for serial collision detection and 28.76 ms including worker scheduling. Full steps took 366.71 ms and 397.88 ms respectively. For the 12-box case, collision detection alone took 3.02 ms and 6.57 ms. All frame checksums agreed. Time both paths in the same run when setting thresholds.
