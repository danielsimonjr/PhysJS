import { solveIslandJob, type IslandJob, type IslandResult } from '../../src/dynamics/islands';

const port = globalThis as unknown as {
  onmessage: (message: { data: IslandJob }) => void;
  postMessage(result: IslandResult): void;
};
port.onmessage = ({ data }) => port.postMessage(solveIslandJob(data));
