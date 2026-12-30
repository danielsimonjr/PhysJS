import { threadCpuUsage } from 'node:process';
import * as P from '@danielsimonjr/physjs';
// Compare equal sets of moving candidates, with updates outside the timed interval.
const n = 48;
for (const [dims, rounded] of [
  [2, false],
  [3, false],
  [3, true],
]) {
  const v = (x, y, z) => [x, y, z].slice(0, dims);
  const w = P.createWorld({
    dims,
    gravity: v(0, 0, 0),
    solver: { broadphase: 'tree' },
  });
  const polygon = Array.from({ length: 32 }, (_, i) => [
    Math.cos((i * Math.PI) / 16),
    Math.sin((i * Math.PI) / 16),
  ]);
  const bodies = [];
  for (let i = 0; i < n; i++) {
    const a = P.addBody(w, { type: 'static', position: v(4 * i, 0, 0) }),
      b = P.addBody(w, {
        type: 'dynamic',
        ...(rounded && { rotation: [0.91, 0.14, 0.27, 0.15] }),
        position: v(4 * i + 1.15, 0.035, 0.015),
      });
    P.addCollider(w, a, {
      shape:
        dims === 2
          ? { type: 'polygon', vertices: polygon }
          : { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
    });
    P.addCollider(w, b, {
      shape: rounded
        ? {
            type: 'roundedBox',
            halfExtents: [0.08, 0.14, 0.08],
            borderRadius: 0.12,
          }
        : { type: dims === 2 ? 'circle' : 'sphere', radius: 0.22 },
      density: 1,
    });
    bodies.push(b);
  }
  const cache = P.createContactSimplexCache();
  const uncached = [],
    cached = [];
  let iterations = 0,
    warm = 0;
  function once(useCache, j) {
    for (let i = 0; i < n; i++)
      P.setPosition(w, bodies[i], v(4 * i + 1.15, 0.035 + 0.00005 * j, 0.015));
    const t = threadCpuUsage();
    const contacts = P.findContacts(w, useCache ? { simplexCache: cache } : {});
    const dt = threadCpuUsage(t);
    if (contacts.length !== n) throw Error('expected ' + n + ' contacts, got ' + contacts.length);
    if (useCache) {
      iterations += cache.stats.iterations;
      warm += cache.stats.warmStarts;
    }
    if (j >= 20) (useCache ? cached : uncached).push((dt.user + dt.system) / 1000);
  }
  // Alternate which mode receives the first scan at the new pose.
  for (let j = 0; j < 81; j++) {
    once(j % 2 === 0, j);
    once(j % 2 !== 0, j);
  }
  const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log({
    dims,
    rounded,
    n,
    uncached: median(uncached),
    cached: median(cached),
    ratio: median(cached) / median(uncached),
    iterations,
    warm,
  });
}
