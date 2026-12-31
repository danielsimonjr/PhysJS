[PhysJS Reference](../../index.md) / [World](index.md) / runPhysicsJob

# runPhysicsJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/parallel.ts#L25)

**Usage**

```ts
runPhysicsJob(job)
```

`runPhysicsJob(job)` routes one physics worker job by shape: a job carrying `pairs` is solved as contact generation, any other job as an island constraint sweep, and the reply `{ id, values: Float64Array }` packs whichever result the job kind produces for transfer back to the scheduling thread.

## Import

```ts
import { runPhysicsJob } from '@danielsimonjr/physjs';
```

## Details

- `job` is a `PhysicsJob` — the union `IslandJob | CollisionJob`. The dispatch rule is one line: `'pairs' in job` routes to the narrowphase worker path, anything else to the island solver path. A `SolverWorker` callback that answers every posted job with `runPhysicsJob(job)` therefore serves both contact generation and constraint sweeps through one code path — `createParallelStepper` posts both job kinds to the same pool.
- Narrowphase branch: the job is `{ id, pairs, planar, margin, simplices? }` and the reply stores one fixed slot per pair — `4 + 4 * maxManifoldPoints` doubles, 20 with the default capacity of 4: the contact point count, then the unit contact normal x, y, z (world frame, pointing from A to B, with z exactly 0 in a planar 2-D world), then up to four points, each as world witness position x, y, z plus penetration depth in metres (positive when the shapes overlap, negative for a speculative point inside the contact margin). A pair whose reply slot keeps count 0 stays wholly zero. With optional `simplices` warm-start hints (present only when the world sets `cacheContactSimplices`) the reply appends a 9-double tail per pair: GJK iterations, warm or rechecked status, the simplex vertex count and up to three vertex-index pairs — counts and indices only, never coordinates.
- Island branch: the job is `{ id, batch }` and the reply stores six doubles per impulse-taking body — linear velocity x, y, z in m/s, then angular velocity x, y, z in rad/s, three components even in 2-D worlds — followed by one double per constraint row impulse, in the same layout `solveIslandJob` packs. No integration, sleeping, events or solver reports run inside either branch.
- The entry point reads and writes only its argument: island sweeps mutate the isolated batch copy the caller posted, so two independent copies of one job produce equal replies, and the live world keeps its state. `runPhysicsJob` is a pure function of the job copy and runs identically on the main thread and inside a Worker.
- The entry point trusts its job and validates nothing itself — reply validation is the consumer's job (`readCollisionResult` and `applyIslandResult` inside the stepper reject wrong lengths, non-finite values or implausible manifolds with `RangeError`, which makes the whole step re-roll to the pre-step world). `runPhysicsJob(undefined)` throws `TypeError` at the dispatch test; an object without `pairs` reaches `solveIslandJob` and throws from the solver walk. A job with an empty `pairs` array answers with a valid zero-length reply.
- The `PhysicsResult` type is `IslandResult` because both reply kinds share the `{ id, values: Float64Array }` echo contract: the `id` always equals the job's `id`, and `values` is always the packed buffer the scheduler decode pass reads back.

### TypeScript signatures

```ts
function runPhysicsJob(job: PhysicsJob): PhysicsResult
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createParallelStepper, createWorld, runPhysicsJob, solveIslandJob, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Await one parallel step of two resting balls, capture one job of each kind posted to the first worker, and route both through runPhysicsJob.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const floor = addBody(world, { type: 'kinematic-position', position: [0, -1] });
addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [40, 1] }, density: 1 });
for (const x of [-6, 6]) {
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const capture = [];
const fake = (sink) => {
  const listeners = new Set();
  return {
    postMessage(job) {
      const clone = structuredClone(job);
      if (sink) sink.push(clone);
      const reply = runPhysicsJob(structuredClone(clone));
      for (const fn of listeners) fn({ data: reply });
    },
    addEventListener(_type, fn) { listeners.add(fn); },
    removeEventListener(_type, fn) { listeners.delete(fn); },
  };
};
const report = await createParallelStepper([fake(capture), fake(null)], { minPairs: 2 })(world, 1 / 120);
const [collision, island] = capture;
const collisionReply = runPhysicsJob(structuredClone(collision));
const islandReply = runPhysicsJob(structuredClone(island));
console.log(JSON.stringify({
  collisionJob: { pairs: 'pairs' in collision, pairsLoaded: collision.pairs.length },
  islandJob: { batch: 'batch' in island, id: islandReply.id === island.id, finite: islandReply.values.every(Number.isFinite) },
  collisionReply: { doubles: collisionReply.values.length, points: collisionReply.values[0], normalZ: collisionReply.values[3], pointZ: collisionReply.values[6] },
  report: { islands: report.islands, jobs: report.jobs, collisionJobs: report.collisionJobs },
}));
```
**Out[1]=**
```text
{"collisionJob":{"pairs":true,"pairsLoaded":1},"islandJob":{"batch":true,"id":true,"finite":true},"collisionReply":{"doubles":20,"points":1,"normalZ":0,"pointZ":0},"report":{"islands":2,"jobs":2,"collisionJobs":2}}
```

A worker pool that answers every job with runPhysicsJob commits a step identical to the serial step: same checksum, two islands, two island jobs and two offloaded contact batches.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const floor = addBody(world, { type: 'kinematic-position', position: [0, -1] });
addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [40, 1] }, density: 1 });
for (const x of [-6, 6]) {
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const reference = structuredClone(world);
step(reference, 1 / 120);
const fake = () => {
  const listeners = new Set();
  return {
    postMessage(job) {
      const reply = runPhysicsJob(structuredClone(job));
      for (const fn of listeners) fn({ data: reply });
    },
    addEventListener(_type, fn) { listeners.add(fn); },
    removeEventListener(_type, fn) { listeners.delete(fn); },
  };
};
const report = await createParallelStepper([fake(), fake()], { minPairs: 2 })(world, 1 / 120);
console.log(JSON.stringify({ parallel: checksum(world) === checksum(reference), islands: report.islands, jobs: report.jobs, collisionJobs: report.collisionJobs }));
```
**Out[2]=**
```text
{"parallel":true,"islands":2,"jobs":2,"collisionJobs":2}
```

### Scope

The call is a pure function of the job copy: two independent copies of the same collision job or island job solve to equal replies under the same id.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const floor = addBody(world, { type: 'kinematic-position', position: [0, -1] });
addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [40, 1] }, density: 1 });
for (const x of [-6, 6]) {
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const capture = [];
const fake = (sink) => {
  const listeners = new Set();
  return {
    postMessage(job) {
      const clone = structuredClone(job);
      if (sink) sink.push(clone);
      const reply = runPhysicsJob(structuredClone(clone));
      for (const fn of listeners) fn({ data: reply });
    },
    addEventListener(_type, fn) { listeners.add(fn); },
    removeEventListener(_type, fn) { listeners.delete(fn); },
  };
};
await createParallelStepper([fake(capture), fake(null)], { minPairs: 2 })(world, 1 / 120);
const [collision, island] = capture;
const eq = (a, b) => a.id === b.id && a.values.length === b.values.length && a.values.every((v, i) => v === b.values[i]);
console.log(JSON.stringify({
  collision: eq(runPhysicsJob(structuredClone(collision)), runPhysicsJob(structuredClone(collision))),
  island: eq(runPhysicsJob(structuredClone(island)), runPhysicsJob(structuredClone(island))),
}));
```
**Out[3]=**
```text
{"collision":true,"island":true}
```

### Properties and Relations

The island branch delegates to solveIslandJob: routing a captured batch job through runPhysicsJob returns the same reply as calling solveIslandJob on an equal copy.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const floor = addBody(world, { type: 'kinematic-position', position: [0, -1] });
addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [40, 1] }, density: 1 });
for (const x of [-6, 6]) {
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const capture = [];
const fake = (sink) => {
  const listeners = new Set();
  return {
    postMessage(job) {
      const clone = structuredClone(job);
      if (sink) sink.push(clone);
      const reply = runPhysicsJob(structuredClone(clone));
      for (const fn of listeners) fn({ data: reply });
    },
    addEventListener(_type, fn) { listeners.add(fn); },
    removeEventListener(_type, fn) { listeners.delete(fn); },
  };
};
await createParallelStepper([fake(capture), fake(null)], { minPairs: 2 })(world, 1 / 120);
const island = capture[1];
const routed = runPhysicsJob(structuredClone(island));
const direct = solveIslandJob(structuredClone(island));
console.log(JSON.stringify({ id: routed.id === direct.id, values: routed.values.length === direct.values.length && routed.values.every((v, i) => v === direct.values[i]) }));
```
**Out[4]=**
```text
{"id":true,"values":true}
```

### Possible Issues

runPhysicsJob validates nothing: undefined reaches the dispatch test and throws TypeError, while a hand-built collision job with an empty pairs array answers with the valid zero-length reply of the echo contract.

**In[5]:=**
```ts
const failure = (job) => {
  try {
    runPhysicsJob(job);
    return 'no throw';
  } catch (error) {
    return error.constructor.name;
  }
};
const empty = runPhysicsJob({ id: 9, pairs: [], margin: 0, planar: false });
console.log(JSON.stringify({ undefined: failure(undefined), id: empty.id, emptyPairs: empty.values.length }));
```
**Out[5]=**
```text
{"undefined":"TypeError","id":9,"emptyPairs":0}
```

## See Also

The island branch delegates to [`solveIslandJob`](solveIslandJob.md); [`createParallelStepper`](createParallelStepper.md) posts both job kinds to a `SolverWorker` pool and validates each reply this function returns.

[`solveIslandJob`](../dynamics/solveIslandJob.md) · [`createParallelStepper`](createParallelStepper.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/parallel.ts#L25)

<!-- END GENERATED -->
