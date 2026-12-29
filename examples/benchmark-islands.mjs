// Run after bun run build. Timings are [serial, two workers], in ms.
import {
  createWorld,
  createParallelStepper,
  step,
  addBody,
  addCollider,
  checksum,
} from '@danielsimonjr/physjs';
import { Worker } from 'node:worker_threads';
const workers = [1, 2].map(() => new Worker(new URL('./solver-worker.mjs', import.meta.url)));
const advance = createParallelStepper(
  workers,
  process.argv.includes('--collisions') ? { minPairs: 2 } : {}
);
try {
  for (const [name, n, h] of [
    ['small', 4, 3],
    ['wide', 40, 3],
    ['dense', 40, 6],
  ]) {
    const w = createWorld({ dims: 2, solver: { iterations: 12, sleeping: false } });
    const fixed = addBody(w, { type: 'static', position: [0, -1] });
    addCollider(w, fixed, { density: 1, shape: { type: 'rectangle', halfExtents: [5 * n, 1] } });
    for (let j = 0; j < n; j++)
      for (let i = 0; i < h; i++) {
        const b = addBody(w, { type: 'dynamic', position: [j * 2, 0.5 + i] });
        addCollider(w, b, { density: 1, shape: { type: 'rectangle', halfExtents: [0.5, 0.5] } });
      }
    const copy = structuredClone(w);
    const times = [[], []],
      solve = [[], []],
      collisions = [[], []];
    for (let j = 0; j < 13; j++) {
      for (const k of [0, 1]) {
        const start = performance.now(),
          hooks = {
            profile: (r) => {
              if (j >= 3) {
                solve[k].push(r.solveMs);
                collisions[k].push(r.collisionMs);
              }
            },
          };
        if (k === 0) step(w, 1 / 120, hooks);
        else await advance(copy, 1 / 120, hooks);
        if (j >= 3) times[k].push(performance.now() - start);
      }
      if (checksum(w) !== checksum(copy)) throw Error('diverged');
    }
    const average = (a) => Number((a.reduce((sum, x) => sum + x, 0) / a.length).toFixed(3));
    console.log({
      name,
      bodies: n * h,
      stepMs: times.map(average),
      solveMs: solve.map(average),
      collisionMs: collisions.map(average),
      checksum: checksum(w),
    });
  }
} finally {
  await Promise.all(workers.map((w) => w.terminate()));
}
