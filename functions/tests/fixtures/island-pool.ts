import { Worker } from 'node:worker_threads';

// Tests running in a shared VM can reuse the threads. Each test still builds
// its own world and stepper. parallel.test.ts also covers cold startup over
// both the Node and the Web Worker protocols.
let idle: Worker[] | undefined;
let expiry: ReturnType<typeof setTimeout> | undefined;

async function terminate(workers: Worker[]) {
  await Promise.all(workers.map((worker) => worker.terminate()));
}

export async function withIslandWorkers(run: (workers: Worker[]) => Promise<void>) {
  const workers =
    idle ??
    Array.from({ length: 2 }, () => new Worker(new URL('./island-worker.ts', import.meta.url)));
  idle = undefined;
  clearTimeout(expiry);
  for (const worker of workers) worker.ref();
  try {
    await run(workers);
  } catch (error) {
    // Pending replies from an interrupted step must never reach another test.
    await terminate(workers);
    throw error;
  }
  if (idle) return terminate(workers);
  idle = workers;
  // Release the pair on inactivity and let a short test run exit immediately.
  for (const worker of workers) worker.unref();
  expiry = setTimeout(() => {
    idle = undefined;
    void terminate(workers);
  }, 60_000);
  expiry.unref();
}
