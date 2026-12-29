import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  checksum,
  createParallelStepper,
  createWorld,
  step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 2, solver: { recycleContacts: true } });
const floor = addBody(world, { type: 'static', position: [0, -1] });
addCollider(world, floor, { density: 1, shape: { type: 'rectangle', halfExtents: [40, 1] } });
for (const x of [-6, -2, 2, 6]) {
  for (let i = 0; i < 3; i++) {
    const box = addBody(world, { type: 'dynamic', position: [x, 0.5 + i] });
    addCollider(world, box, { density: 1, shape: { type: 'rectangle', halfExtents: [0.5, 0.5] } });
  }
}

const reference = structuredClone(world);
const workers = Array.from(
  { length: 2 },
  () => new Worker(new URL('./solver-worker.mjs', import.meta.url))
);
const advance = createParallelStepper(workers, { minPairs: 2 });
try {
  for (let frame = 1; frame <= 10; frame++) {
    step(reference, 1 / 60);
    const report = await advance(world, 1 / 60);
    if (frame === 1) assert.equal(report.collisionJobs, 2);
    assert.equal(checksum(world), checksum(reference));
    if (frame === 10) console.log({ frame, ...report, checksum: checksum(world) });
  }
} finally {
  await Promise.all(workers.map((worker) => worker.terminate()));
}
