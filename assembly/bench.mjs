// Run after bun run build. Include the host copies, sleep checks and solver.
import {
  addBody,
  checksum,
  createWasmStepper,
  createWorld,
  step,
} from '../functions/dist/index.js';

function runner(advance) {
  const world = createWorld({ dims: 3 });
  for (let i = 0; i < 2000; i++) addBody(world, { type: 'dynamic', mass: i + 1 });
  const times = [];
  return {
    run() {
      const start = performance.now();
      for (let i = 0; i < 100; i++) advance(world, 1 / 60);
      times.push(performance.now() - start);
    },
    checksum: () => checksum(world),
    median: () => times.slice(2).sort((a, b) => a - b)[3],
  };
}

const ts = runner(step);
const scalar = runner(createWasmStepper({ simd: 'off' }));
const selected = createWasmStepper();
const wasm = runner(selected);
for (let i = 0; i < 9; i++) {
  const order = [
    [ts, scalar, wasm],
    [scalar, wasm, ts],
    [wasm, ts, scalar],
  ][i % 3];
  for (const trial of order) trial.run();
}
if (ts.checksum() !== wasm.checksum() || ts.checksum() !== scalar.checksum())
  throw new Error('World checksums differ');
console.table({
  'TypeScript (ms)': ts.median(),
  'Scalar WASM (ms)': scalar.median(),
  'Auto WASM (ms)': wasm.median(),
  SIMD: selected.simd,
});
