import { parentPort } from 'node:worker_threads';
import { solveIslandJob } from '@danielsimonjr/physjs';

parentPort.on('message', (job) => {
  const result = solveIslandJob(job);
  parentPort.postMessage(result, [result.values.buffer]);
});
