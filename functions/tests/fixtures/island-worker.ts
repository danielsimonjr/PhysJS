import { parentPort } from 'node:worker_threads';
import { runPhysicsJob, type PhysicsJob } from '../../src/world/parallel';
parentPort!.on('message', (job: PhysicsJob) => {
  const result = runPhysicsJob(job);
  parentPort!.postMessage(result);
});
