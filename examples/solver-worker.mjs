import { parentPort } from 'node:worker_threads';
import { runPhysicsJob } from '@danielsimonjr/physjs';

parentPort.on('message', (job) => {
  const result = runPhysicsJob(job);
  parentPort.postMessage(result, [result.values.buffer]);
});
