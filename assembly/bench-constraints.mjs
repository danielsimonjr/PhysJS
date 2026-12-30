// Run after bun run build. Measure the full step, including scratch packing
// and constraint scatter. Each disk touches only the same fixed floor.
import { strict as assert } from 'node:assert';
import {
  addBody,
  addCollider,
  checksum,
  createWasmStepper,
  createWorld,
  step,
} from '../functions/dist/index.js';

function runner(advance) {
  const world = createWorld({ dims: 2, gravity: [0, -9.81], solver: { sleeping: false } });
  const floor = addBody(world, { type: 'static' });
  addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
  for (let i = 0; i < 32; i++) {
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      position: [2 * i, 0.5],
      linearVelocity: [0.05 * (i % 3), 0],
    });
    addCollider(world, body, {
      density: 1 + 0.125 * (i % 5),
      shape: { type: 'circle', radius: 0.5 },
      friction: 0.45,
      restitution: 0,
    });
  }
  const times = [];
  let pairs = 0;
  return {
    run() {
      const start = performance.now();
      for (let i = 0; i < 5; i++) {
        advance(world, 1 / 120);
        pairs += advance.constraintPairs ?? 0;
      }
      times.push(performance.now() - start);
    },
    digest: () => checksum(world),
    count: () => pairs,
    median: () => times.slice(2).sort((a, b) => a - b)[3],
  };
}

const selected = createWasmStepper();
const ts = runner(step);
const scalar = runner(createWasmStepper({ simd: 'off' }));
const auto = runner(selected);
const runs = [ts, scalar, auto];
for (let i = 0; i < 9; i++) {
  for (let j = 0; j < runs.length; j++) runs[(i + j) % runs.length].run();
  assert.equal(ts.digest(), scalar.digest());
  assert.equal(ts.digest(), auto.digest());
  assert.equal(scalar.count(), auto.count());
}
assert.ok(auto.count() > 0);
console.table({
  'TypeScript (ms per five steps)': ts.median(),
  'Scalar WASM (ms per five steps)': scalar.median(),
  'Auto WASM (ms per five steps)': auto.median(),
  'WASM pairs per run': auto.count(),
  SIMD: selected.simd,
  checksum: auto.digest(),
});
