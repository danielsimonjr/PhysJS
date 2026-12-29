import { parentPort } from 'node:worker_threads';
import { solveIslandJob, type IslandJob } from '../../src/dynamics/islands';
parentPort!.on('message', (job: IslandJob) => {
  const result = solveIslandJob(job);
  parentPort!.postMessage(result);
});
