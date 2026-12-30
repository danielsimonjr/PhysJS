import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createSimplexCache, shapeDistance, timeOfImpact } from '@danielsimonjr/physjs';

// The first twelve poses from the moving convex-pair reference trace.
function pair(dims, i) {
  const v = (x, y, z = 0) => [x, y, z].slice(0, dims);
  const type = dims === 2 ? 'roundedRectangle' : 'roundedBox';
  const angle = 0.38 + 0.007 * i;
  const k = Math.sin(angle / 2) / Math.sqrt(14);
  const a = { shape: { type, halfExtents: v(0.9, 0.65, 0.75), borderRadius: 0.1 } };
  const b = {
    shape: { type, halfExtents: v(0.35, 0.45, 0.28), borderRadius: 0.06 },
    position: v(2.7 - 0.008 * i, 0.018 * i - 0.16, 0.14 - 0.003 * i),
    rotation: dims === 2 ? [angle] : [Math.cos(angle / 2), k, 2 * k, 3 * k],
    displacement: v(-2.5, 0),
  };
  return [a, b];
}

for (const dims of [2, 3]) {
  const inputs = Array.from({ length: 12 }, (_, i) => pair(dims, i));
  for (const [label, query, field] of [
    ['distance', shapeDistance, 'distance'],
    ['time of impact', timeOfImpact, 'fraction'],
  ]) {
    const expected = inputs.map(([a, b]) => query(a, b)[field]);
    const verify = createSimplexCache();
    for (const [index, [a, b]] of inputs.entries()) {
      assert.ok(Math.abs(query(a, b, { cache: verify })[field] - expected[index]) < 1e-10);
      if (index > 0) assert.ok(verify.stats.warmStarts > 0);
    }
    function trial(count, useCache) {
      const options = useCache ? { cache: createSimplexCache() } : undefined;
      let sum = 0;
      const start = performance.now();
      for (let i = 0; i < count; i++) {
        const [a, b] = inputs[i % inputs.length];
        sum += query(a, b, options)[field];
      }
      const elapsed = performance.now() - start;
      assert.ok(sum > 0);
      return elapsed;
    }

    trial(500, false);
    trial(500, true);
    const batches = [[], []];
    for (let i = 0; i < 7; i++) {
      for (const useCache of [i % 2, 1 - (i % 2)]) batches[useCache].push(trial(1000, useCache));
    }
    const [uncached, cached] = batches.map((ms) => ms.sort((a, b) => a - b)[3]);
    console.log(
      `${dims}D ${label} (median ms/1000)   uncached ${uncached.toFixed(2)}   cached ${cached.toFixed(2)}`
    );
  }
}
