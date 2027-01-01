[PhysJS Reference](../../index.md) / [World](index.md) / runPhysicsJob

# runPhysicsJob

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:26`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L26)

**Usage**

```ts
runPhysicsJob(job)
```

`runPhysicsJob(job)` does one unit of work for a parallel stepper and returns `{ id, values }`. A job with a `pairs` field generates contacts. Any other job solves a batch of constraints.

## Import

```ts
import { runPhysicsJob } from '@danielsimonjr/physjs';
```

## Details

- Call the function in the message handler of a worker and post the result back. `createParallelStepper` sends the jobs and reads the results.
- `id` in the result is the `id` of the job. The stepper uses it to match a reply to a job.
- A collision job has `id`, `pairs`, `planar`, `margin` (metres) and an optional `simplices` list. Each pair holds the handle, the collider record and the world pose of both shapes.
- For each pair, `values` holds 20 numbers: the point count, the unit normal from A to B (3 numbers), and up to 4 points. Each point has a world position (3 numbers) and a depth in metres. Unused numbers are 0.
- With `simplices`, the reply also has 9 numbers for each pair, after all the contact data. They hold search counters and vertex indices.
- An island job has `id` and `batch`. `values` holds 6 numbers for each body that takes impulses: the linear velocity in m/s and the angular velocity in rad/s. One accumulated impulse for each constraint row follows.
- An island job changes `job.batch` in place. A collision job does not change its input.
- The function does not check the job. The stepper checks each reply and throws a `RangeError` for a wrong length or a value that is not finite.
- The function has no access to a world. It does not move bodies, queue events or advance time.

### TypeScript signatures

```ts
function runPhysicsJob(job: PhysicsJob): PhysicsResult
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, checksum, createParallelStepper, createWorld, runPhysicsJob, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Two circles of radius 0.5 m are 0.9 m apart. The reply holds 1 point, the normal `[1, 0, 0]`, the position `[0.45, 0, 0]` and a depth of 0.1 m.

**In[1]:=**
```ts
const circle = (handle, x) => ({
  handle,
  record: { body: handle, shape: { type: 'circle', radius: 0.5 } },
  pose: {
    position: [x, 0, 0],
    rotation: [1, 0, 0, 0],
    inverse: [1, 0, 0, 0],
    matrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  },
});
const reply = runPhysicsJob({ id: 7, planar: true, margin: 0, pairs: [[circle(1, 0), circle(2, 0.9)]] });
const used = Array.from(reply.values.slice(0, 8));
const expected = [1, 1, 0, 0, 0.45, 0, 0, 0.1];
assert.equal(reply.id, 7);
assert.equal(reply.values.length, 20);
assert.ok(used.every((x, i) => Math.abs(x - expected[i]) < 1e-9));
console.log(used.map((x) => Number(x.toFixed(6))));
```
**Out[1]=**
```text
[1,1,0,0,0.45,0,0,0.1]
```

### Scope

A stepper with 2 workers sends both kinds of job: 2 collision jobs and then 2 island jobs.

**In[2]:=**
```ts
const jobs = [];
const makeWorker = () => {
  const listeners = new Set();
  return {
    postMessage(job) {
      jobs.push(structuredClone(job));
      const data = runPhysicsJob(structuredClone(job));
      for (const listener of [...listeners]) listener({ data });
    },
    addEventListener: (type, listener) => listeners.add(listener),
    removeEventListener: (type, listener) => listeners.delete(listener),
  };
};
const world = createWorld({ dims: 2, gravity: [0, -10] });
for (const x of [0, 5]) {
  const floor = addBody(world, { type: 'static', position: [x, -1] });
  addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const report = await createParallelStepper([makeWorker(), makeWorker()], { minPairs: 2 })(world, 1 / 60);
const kinds = jobs.map((job) => ('pairs' in job ? 'collision' : 'island'));
assert.deepEqual(kinds, ['collision', 'collision', 'island', 'island']);
assert.deepEqual([report.collisionJobs, report.jobs], [2, 2]);
console.log(kinds);
```
**Out[2]=**
```text
["collision","collision","island","island"]
```

### Properties and Relations

The parallel step gives the same world as the serial `step`. Both checksums are equal.

**In[3]:=**
```ts
const jobs = [];
const makeWorker = () => {
  const listeners = new Set();
  return {
    postMessage(job) {
      jobs.push(structuredClone(job));
      const data = runPhysicsJob(structuredClone(job));
      for (const listener of [...listeners]) listener({ data });
    },
    addEventListener: (type, listener) => listeners.add(listener),
    removeEventListener: (type, listener) => listeners.delete(listener),
  };
};
const world = createWorld({ dims: 2, gravity: [0, -10] });
for (const x of [0, 5]) {
  const floor = addBody(world, { type: 'static', position: [x, -1] });
  addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const serial = structuredClone(world);
await createParallelStepper([makeWorker(), makeWorker()], { minPairs: 2 })(world, 1 / 60);
step(serial, 1 / 60);
const equal = checksum(world) === checksum(serial);
assert.equal(jobs.length, 4);
assert.equal(equal, true);
console.log(equal);
```
**Out[3]=**
```text
true
```

An island reply for 1 ball on a floor has 9 numbers: 6 velocities, 1 normal impulse and 2 friction impulses.

**In[4]:=**
```ts
const jobs = [];
const makeWorker = () => {
  const listeners = new Set();
  return {
    postMessage(job) {
      jobs.push(structuredClone(job));
      const data = runPhysicsJob(structuredClone(job));
      for (const listener of [...listeners]) listener({ data });
    },
    addEventListener: (type, listener) => listeners.add(listener),
    removeEventListener: (type, listener) => listeners.delete(listener),
  };
};
const world = createWorld({ dims: 2, gravity: [0, -10] });
for (const x of [0, 5]) {
  const floor = addBody(world, { type: 'static', position: [x, -1] });
  addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
await createParallelStepper([makeWorker(), makeWorker()])(world, 1 / 60);
const reply = runPhysicsJob(structuredClone(jobs[0]));
const [vx, vy] = reply.values;
assert.equal(reply.values.length, 9);
assert.ok(vx === 0 && vy > 0);
assert.ok(reply.values[6] > 0);
console.log(reply.values.length);
```
**Out[4]=**
```text
9
```

### Possible Issues

An island job changes its batch. Pass a copy when the job is necessary again. The first log value is for the collision job, and the second is for the island job.

**In[5]:=**
```ts
const jobs = [];
const makeWorker = () => {
  const listeners = new Set();
  return {
    postMessage(job) {
      jobs.push(structuredClone(job));
      const data = runPhysicsJob(structuredClone(job));
      for (const listener of [...listeners]) listener({ data });
    },
    addEventListener: (type, listener) => listeners.add(listener),
    removeEventListener: (type, listener) => listeners.delete(listener),
  };
};
const world = createWorld({ dims: 2, gravity: [0, -10] });
for (const x of [0, 5]) {
  const floor = addBody(world, { type: 'static', position: [x, -1] });
  addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [x, 0.4] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
await createParallelStepper([makeWorker(), makeWorker()], { minPairs: 2 })(world, 1 / 60);
const changed = [jobs[0], jobs[2]].map((job) => {
  const before = JSON.stringify(job);
  runPhysicsJob(job);
  return JSON.stringify(job) !== before;
});
assert.deepEqual(changed, [false, true]);
console.log(changed);
```
**Out[5]=**
```text
[false,true]
```

The function does not check its input. A job with neither `pairs` nor `batch` fails with a `TypeError` inside the solver.

**In[6]:=**
```ts
let name = '';
try {
  runPhysicsJob({ id: 1 });
} catch (error) {
  name = error.name;
}
assert.equal(name, 'TypeError');
console.log(name);
```
**Out[6]=**
```text
TypeError
```

## See Also

See [`createParallelStepper`](createParallelStepper.md) for the scheduler that sends the jobs, [`step`](step.md) for the serial step, [`checksum`](checksum.md) to compare the results, and [`createWasmStepper`](../webassembly/createWasmStepper.md).

[`createParallelStepper`](createParallelStepper.md) · [`step`](step.md) · [`checksum`](checksum.md) · [`createWasmStepper`](../webassembly/createWasmStepper.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L26`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/parallel.ts#L26)

<!-- END GENERATED -->
