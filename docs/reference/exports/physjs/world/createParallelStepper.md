[PhysJS Reference](../../index.md) / [World](index.md) / createParallelStepper

# createParallelStepper

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:110`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/parallel.ts#L110)

**Usage**

```ts
createParallelStepper(workers, options)
```

Create an asynchronous world stepper that can dispatch solver work to dedicated workers or message ports.

## Import

```ts
import { createParallelStepper } from '@danielsimonjr/physjs';
```

## Details

- Pass a nonempty list of distinct workers or message ports. The caller handles the workers' lifecycle.
- With only one port, constraint solving stays local. The report distinguishes constraint jobs from collision jobs.
- Do not overlap steps on the same world. The stepper reads and applies worker results to a private trial before publishing it.

### TypeScript signatures

```ts
function createParallelStepper(workers: readonly SolverWorker[], options?: ParallelOptions): (world: World, dt: number, hooks?: StepHooks) => Promise<SolverReport>
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createParallelStepper, createWorld, addBody, addCollider, runPhysicsJob, getPosition, step } from '@danielsimonjr/physjs';
import { MessageChannel } from 'node:worker_threads';
```

### Basic Examples

Use a message port and await a step of an empty world.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const { port1, port2 } = new MessageChannel();
try {
  const advance = createParallelStepper([port1]);
  const report = await advance(world, 0.25);
  assert.equal(world.time, 0.25);
  assert.equal(report.jobs, 0);
  console.log(world.time, report.jobs);
} finally {
  port1.close();
  port2.close();
}
```
**Out[1]=**
```text
0.25 0
```

### Scope

Dispatch two constraint islands across two message ports. The receivers call the physics job handler in the same process.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
for (const x of [0, 10]) {
  const ground = addBody(world, { type: 'static', position: [x, 0] });
  const body = addBody(world, { type: 'dynamic', position: [x, 1.5] });
  addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
}
const channels = [new MessageChannel(), new MessageChannel()];
try {
  for (const { port2 } of channels) {
    port2.on('message', (job) => port2.postMessage(runPhysicsJob(job)));
  }
  const advance = createParallelStepper(channels.map(({ port1 }) => port1));
  const report = await advance(world, 0.125);
  assert.equal(report.islands, 2);
  assert.ok(report.rows > 0);
  assert.equal(report.jobs, 2);
  console.log(report.islands, report.jobs);
} finally {
  for (const { port1, port2 } of channels) {
    port1.close();
    port2.close();
  }
}
```
**Out[2]=**
```text
2 2
```

### Properties and Relations

With two constraint islands and one port, solve locally and compare both body positions with a discrete step.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const bodies = [];
for (const x of [0, 10]) {
  const ground = addBody(world, { type: 'static', position: [x, 0] });
  const body = addBody(world, { type: 'dynamic', position: [x, 1.5] });
  addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
  addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
  bodies.push(body);
}
const comparison = structuredClone(world);
const { port1, port2 } = new MessageChannel();
try {
  const advance = createParallelStepper([port1]);
  const report = await advance(world, 0.125);
  step(comparison, 0.125);
  assert.equal(report.islands, 2);
  assert.ok(report.rows > 0);
  assert.equal(report.jobs, 0);
  for (const body of bodies) {
    assert.deepEqual(getPosition(world, body), getPosition(comparison, body));
  }
  console.log(report.islands, report.jobs);
} finally {
  port1.close();
  port2.close();
}
```
**Out[3]=**
```text
2 0
```

### Possible Issues

Reject the same port twice in a worker list.

**In[4]:=**
```ts
const { port1, port2 } = new MessageChannel();
try {
  assert.throws(() => createParallelStepper([port1, port1]), RangeError);
  console.log('duplicate port rejected');
} finally {
  port1.close();
  port2.close();
}
```
**Out[4]=**
```text
duplicate port rejected
```

## See Also

[`runPhysicsJob`](runPhysicsJob.md) · [`step`](step.md) · [`stepWithReports`](stepWithReports.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L110`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/parallel.ts#L110)

<!-- END GENERATED -->
