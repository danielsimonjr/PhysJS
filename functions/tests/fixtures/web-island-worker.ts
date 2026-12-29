import { runPhysicsJob, type PhysicsJob, type PhysicsResult } from '../../src/world/parallel';

const port = globalThis as unknown as {
  onmessage: (message: { data: PhysicsJob }) => void;
  postMessage(result: PhysicsResult): void;
};
port.onmessage = ({ data }) => port.postMessage(runPhysicsJob(data));
