import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import {
  createWorld,
  addBody,
  addCollider,
  removeCollider,
  removeBody,
  setPosition,
  setRotation,
  setLinearVelocity,
  getPosition,
  getLinearVelocity,
  setColliderEnabled,
  setColliderShape,
  setCollisionGroups,
  setSensor,
  setColliderContactSkin,
  setBodyEnabled,
  setBodySolverOptions,
  createContactSimplexCache,
  getContactSimplexStats,
  setContactSimplexCaching,
  isContactSimplexCachingEnabled,
  setContactRecycleDistance,
  step,
  createWasmStepper,
  createParallelStepper,
  runPhysicsJob,
  snapshot,
  restore,
  checksum,
  findContacts,
  drainEvents,
  loadScenario,
  serializeScenario,
  type WorldOptions,
  type ContactManifold,
  type SolverWorker,
  type PhysicsJob,
} from '../src/index';

const samples = readFileSync(
  new URL('./fixtures/box-contact-simplices.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const dt = 0.001,
  wasm = createWasmStepper();
function scene(dims: 2 | 3, count = 1, extra: WorldOptions['solver'] = {}) {
  const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dims);
  const w = createWorld({
    dims,
    gravity: v(),
    solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true, ...extra },
  });
  const pairs = Array.from({ length: count }, (_, i) => {
    const fixed = addBody(w, { type: 'static', position: v(i * 5) });
    const a = addCollider(w, fixed, {
      shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.9, 0.65, 0.75) },
      density: 1,
    });
    const moving = addBody(w, { type: 'dynamic', position: v(i * 5 + 1.1, -0.4, 0.23) });
    const b = addCollider(w, moving, {
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.22 },
      density: 1,
    });
    return { fixed, moving, a, b };
  });
  return { w, pairs, v };
}

function compare(a: readonly ContactManifold[], b: readonly ContactManifold[]) {
  expect(a.length).toBe(b.length);
  for (const [i, x] of a.entries()) {
    const y = b[i]!;
    expect([x.colliderA, x.colliderB]).toEqual([y.colliderA, y.colliderB]);
    for (const [k, n] of x.normal.entries()) expect(n).toBeCloseTo(y.normal[k]!, 10);
    expect(x.points.length).toBe(y.points.length);
    for (const [j, p] of x.points.entries()) {
      expect(p.depth).toBeCloseTo(y.points[j]!.depth, 10);
      for (const [k, c] of p.position.entries())
        expect(c).toBeCloseTo(y.points[j]!.position[k]!, 9);
    }
  }
}

for (const dims of [2, 3] as const) {
  it(
    'matches the native Box' + dims + 'D scene across face, rim, separation and re-entry',
    () => {
      const rows = samples.filter((row) => row[0] === dims);
      expect(rows.length).toBe(24);
      for (const broadphase of ['sweep', 'tree'] as const) {
        const advance = broadphase === 'sweep' ? step : wasm;
        const { w, pairs, v } = scene(dims, 1, { broadphase });
        const body = pairs[0]!.moving;
        const ref = structuredClone(w);
        setContactSimplexCaching(ref, false);
        const warm = createContactSimplexCache();
        let coldWork = 0,
          warmWork = 0,
          hits = 0,
          coldNative = 0,
          warmNative = 0,
          contacts = 0;
        for (const row of rows) {
          for (const world of [w, ref]) {
            setPosition(world, body, row.slice(2, 2 + dims));
            setLinearVelocity(world, body, v());
          }
          const cold = createContactSimplexCache();
          const cached = findContacts(w, { margin: 0.08, simplexCache: warm });
          compare(cached, findContacts(w, { margin: 0.08, simplexCache: cold }));
          compare(cached, findContacts(ref, { margin: 0.08 }));
          const hit = cached[0]!;
          const separation = -hit.points[0]!.depth;
          expect(separation).toBeCloseTo(row[10]!, 6);
          expect(separation).toBeCloseTo(row[11]!, 6);
          expect(separation <= 0).toBe(!!row[5]);
          if (row[5]) {
            contacts++;
            expect(separation).toBeCloseTo(row[6]!, 6);
            for (const [k, n] of hit.normal.entries()) expect(n).toBeCloseTo(row[7 + k]!, 6);
          }
          advance(w, dt);
          advance(ref, dt);
          expect(getContactSimplexStats(w)).toEqual(warm.stats);
          expect(getContactSimplexStats(ref).entries).toBe(0);
          expect(drainEvents(w).map((e) => e.type)).toEqual(drainEvents(ref).map((e) => e.type));
          for (const read of [getPosition, getLinearVelocity]) {
            const baseline = read(ref, body);
            for (const [i, n] of read(w, body).entries()) expect(n).toBeCloseTo(baseline[i]!, 8);
          }
          coldWork += cold.stats.iterations;
          warmWork += warm.stats.iterations;
          hits += warm.stats.warmStarts;
          coldNative += row[12]!;
          warmNative += row[13]!;
        }
        expect(contacts).toBe(20);
        expect([coldNative, warmNative]).toEqual(dims === 2 ? [66, 27] : [42, 4]);
        expect([coldWork, warmWork, hits]).toEqual(dims === 2 ? [96, 31, 22] : [66, 40, 18]);
      }
    },
    30000
  );

  it(
    'retires only stale ' + dims + 'D pairs on shape, skin, mask, disable and removal edits',
    () => {
      const { w, pairs, v } = scene(dims, 3);
      const [x, y, z] = pairs;
      step(w, dt);
      expect(getContactSimplexStats(w).entries).toBe(3);
      const start = snapshot(w);
      const a = x!.a;
      for (const change of [
        () =>
          setColliderShape(w, a, {
            type: dims === 2 ? 'rectangle' : 'box',
            halfExtents: v(0.91, 0.65, 0.75),
          }),
        () => setColliderContactSkin(w, a, 0.02),
        () => setCollisionGroups(w, a, { membership: 0, filter: 0 }),
        () => setSensor(w, a, true),
        () => setColliderEnabled(w, a, false),
        () => setBodyEnabled(w, x!.moving, false),
        () => removeCollider(w, a),
        () => removeBody(w, x!.fixed),
      ]) {
        restore(w, start);
        change();
        expect(getContactSimplexStats(w).entries).toBe(2);
        step(w, dt);
        expect(getContactSimplexStats(w).warmStarts).toBe(2);
      }
      restore(w, start);
      setPosition(w, y!.moving, v(100));
      setPosition(w, z!.moving, v(200));
      step(w, dt);
      expect(getContactSimplexStats(w).entries).toBe(1);
      setPosition(w, x!.moving, v(0.1, 0.2));
      step(w, dt);
      expect(getContactSimplexStats(w)).toMatchObject({ entries: 0, warmStarts: 0, fallbacks: 1 });
    }
  );

  it(
    'distinguishes a query cache from solver state and rebinds across ' +
      dims +
      'D edits and restores',
    () => {
      const { w, pairs, v } = scene(dims);
      const { a, moving } = pairs[0]!;
      const cache = createContactSimplexCache();
      const query = (world = w) => findContacts(world, { simplexCache: cache });
      const initial = checksum(w);
      query();
      query();
      expect(cache.stats.warmStarts).toBe(1);
      expect(checksum(w)).toBe(initial);
      expect(getContactSimplexStats(w).entries).toBe(0);
      const before = cache.stats;
      expect(() => findContacts(w, { margin: -1, simplexCache: cache })).toThrow();
      expect(cache.stats).toEqual(before);
      expect(() => findContacts(w, { simplexCache: {} as never })).toThrow(
        /createContactSimplexCache/
      );
      expect(Object.isFrozen(cache.stats)).toBe(true);
      setColliderShape(w, a, {
        type: dims === 2 ? 'rectangle' : 'box',
        halfExtents: v(0.91, 0.65, 0.75),
      });
      compare(query(), findContacts(w));
      expect(cache.stats.warmStarts).toBe(0);
      query();
      expect(cache.stats.warmStarts).toBe(1);
      restore(w, snapshot(w));
      query();
      expect(cache.stats.warmStarts).toBe(0);
      query(scene(dims).w);
      expect(cache.stats.warmStarts).toBe(0);
      query();
      query();
      expect(cache.stats.warmStarts).toBe(1);
      setPosition(w, moving, v(100));
      query();
      expect(cache.stats.entries).toBe(0);
      cache.clear();
      expect(cache.stats).toEqual({
        iterations: 0,
        evaluations: 0,
        warmStarts: 0,
        fallbacks: 0,
        entries: 0,
      });
    }
  );

  it(
    'repeats the ordinary ' + dims + 'D contact decision within tolerance at both thresholds',
    () => {
      const { w, pairs, v } = scene(dims);
      const { a, moving } = pairs[0]!;
      setColliderContactSkin(w, a, 0.02);
      const simplexCache = createContactSimplexCache();
      const run = () => findContacts(w, { margin: 0.08, simplexCache });
      run();
      for (const x of [1.14, 1.14 + 1e-11, 1.14 - 1e-11, 1.22, 1.22 + 1e-11, 1.22 - 1e-11]) {
        setPosition(w, moving, v(x, -0.4, 0.23));
        expect(run()).toEqual(findContacts(w, { margin: 0.08 }));
        expect(simplexCache.stats).toMatchObject({ warmStarts: 0, fallbacks: 1, evaluations: 2 });
      }
    }
  );

  it('survives ' + dims + 'D checkpoints, exact manifold reuse and mixed island substeps', () => {
    const { w, pairs, v } = scene(dims, 2, { recycleContacts: true });
    const moving = pairs[0]!.moving;
    setSensor(w, pairs[1]!.b, true);
    setBodySolverOptions(w, moving, { additionalSolverIterations: 2 });
    step(w, dt);
    expect(getContactSimplexStats(w).entries).toBe(2);
    const saved = snapshot(w);
    const tick = () => {
      setPosition(w, moving, v(1.1, -0.395, 0.23));
      let recycled = 0;
      step(w, dt, {
        profile: (p) => {
          recycled = p.recycledManifolds;
        },
      });
      expect(recycled).toBe(1);
      expect(getContactSimplexStats(w)).toMatchObject({
        entries: 2,
        warmStarts: 1,
        evaluations: 1,
      });
      return checksum(w);
    };
    const sum = tick();
    restore(w, saved);
    expect(tick()).toBe(sum);
    setContactRecycleDistance(w, 0);
    step(w, dt);
    expect(getContactSimplexStats(w).warmStarts).toBe(2);
    const prior = checksum(w);
    expect(() => setContactSimplexCaching(w, 1 as never)).toThrow(/boolean/);
    expect(checksum(w)).toBe(prior);
    setContactSimplexCaching(w, false);
    expect(w.solver.contactSimplices).toBeUndefined();
    step(w, dt);
    expect(isContactSimplexCachingEnabled(w)).toBe(false);
    setContactSimplexCaching(w, true);
    step(w, dt);
    expect(getContactSimplexStats(w).warmStarts).toBe(0);
  });

  it(
    'handles rotating and reoriented ' + dims + 'D geometry with changing support vertices',
    () => {
      const { w, pairs, v } = scene(dims);
      const { a, b, fixed, moving } = pairs[0]!;
      const simplexCache = createContactSimplexCache();
      setColliderShape(w, b, {
        type: dims === 2 ? 'roundedRectangle' : 'roundedBox',
        halfExtents: v(0.1, 0.12, 0.13),
        borderRadius: 0.1,
      });
      const rotation = (x: number) =>
        dims === 2 ? [x] : [Math.cos(x / 2), 0.08, 0.05, Math.sin(x / 2)];
      const run = () => findContacts(w, { margin: 0.01, simplexCache });
      let warm = 0,
        fallback = 0;
      for (let i = 0; i < 24; i++) {
        const angle = i < 12 ? 0.45 + i * 0.005 : 0.55 + i * 0.01;
        setRotation(w, moving, rotation(angle));
        setPosition(w, moving, v(i < 12 ? 1.1 : 0.26, -0.4 + i * 0.01 + (i < 12 ? 0 : 1.05), 0.23));
        compare(run(), findContacts(w, { margin: 0.01 }));
        warm += simplexCache.stats.warmStarts;
        fallback += simplexCache.stats.fallbacks;
      }
      expect(warm).toBeGreaterThan(8);
      expect(fallback).toBeGreaterThan(0);
      if (dims === 3) {
        // Exactly parallel edge against a face. A nearly zero normal component
        // must not reverse the order of equally deep points.
        for (let i = 0; i < 12; i++) {
          const angle = 0.1 + i * 0.005;
          setRotation(w, moving, [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)]);
          setPosition(w, moving, v(1.1, -0.4 + i * 0.01, 0.23));
          const patch = run();
          expect(patch).toEqual(findContacts(w, { margin: 0.01 }));
          expect(patch[0]!.points.length).toBe(2);
          expect(simplexCache.stats.entries).toBe(0);
        }
      }
      setRotation(w, fixed, rotation(0.7));
      compare(run(), findContacts(w, { margin: 0.01 }));
      setColliderShape(w, a, { type: dims === 2 ? 'halfSpace2d' : 'halfSpace', normal: v(1) });
      compare(run(), findContacts(w, { margin: 0.01 }));
      expect(simplexCache.stats.evaluations).toBe(0);
    }
  );
}

it('supports solver configuration in JSON and YAML and leaves omitted options absent', () => {
  const w = createWorld({ dims: 2 });
  expect(isContactSimplexCachingEnabled(w)).toBe(false);
  expect(w.solver.options?.cacheContactSimplices).toBeUndefined();
  expect(() => createWorld({ dims: 2, solver: { cacheContactSimplices: 1 as never } })).toThrow(
    /boolean/
  );
  const source = JSON.stringify({
    version: 1,
    world: { dims: 2, solver: { cacheContactSimplices: true } },
    assets: [],
    instances: [],
  });
  const trial = loadScenario(source, 'json');
  expect(isContactSimplexCachingEnabled(trial.world)).toBe(true);
  expect(
    isContactSimplexCachingEnabled(
      loadScenario(serializeScenario(trial.scenario, 'yaml'), 'yaml').world
    )
  ).toBe(true);
});

it('keeps mixed geometry, edited pairs and late worker merges bit-identical to serial stepping', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    for (const dims of [2, 3] as const) {
      const { w, pairs, v } = scene(dims, 6);
      const [x, y, z] = pairs;
      setColliderShape(w, pairs[5]!.a, { type: dims === 2 ? 'circle' : 'sphere', radius: 0.95 });
      const serial = structuredClone(w);
      const parallel = createParallelStepper(workers, { minPairs: 1, wasm: dims === 3 });
      const ref = dims === 3 ? wasm : step;
      for (let frame = 0; frame < 10; frame++) {
        for (const world of [w, serial]) {
          for (const [i, { moving }] of pairs.entries()) {
            setPosition(
              world,
              moving,
              v(i * 5 + (frame === 1 ? 1.12 : 1.1), -0.4 + frame * 0.005, 0.23)
            );
            setLinearVelocity(world, moving, v());
          }
          if (frame === 2) setSensor(world, x!.a, true);
          if (frame === 3)
            setColliderShape(world, y!.a, {
              type: dims === 2 ? 'rectangle' : 'box',
              halfExtents: v(0.91, 0.65, 0.75),
            });
          if (frame === 4) restore(world, snapshot(world));
          if (frame === 5)
            setBodySolverOptions(world, z!.moving, { additionalSolverIterations: 1 });
          if (frame === 6) setContactSimplexCaching(world, false);
          if (frame === 7) setContactSimplexCaching(world, true);
          if (frame === 9) setColliderEnabled(world, y!.a, false);
        }
        ref(serial, dt);
        const report = await parallel(w, dt);
        expect(report.collisionJobs).toBe(2);
        const stats = getContactSimplexStats(w);
        expect(stats).toEqual(getContactSimplexStats(serial));
        if (frame === 1)
          expect(stats).toMatchObject({ evaluations: 10, fallbacks: 5, warmStarts: 0 });
        if (frame === 6) expect(stats.entries).toBe(0);
        if (frame === 8) expect(stats.warmStarts).toBeGreaterThan(1);
        expect(checksum(w)).toEqual(checksum(serial));
        expect(drainEvents(w)).toEqual(drainEvents(serial));
      }
    }
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}, 60000);

function local(
  mutator?: (job: Extract<PhysicsJob, { pairs: unknown }>, values: Float64Array) => void
): SolverWorker {
  const listeners = new Set<(e: { data: unknown }) => void>();
  return {
    postMessage(original) {
      const job = structuredClone(original);
      const data = runPhysicsJob(job);
      if ('pairs' in job) mutator?.(job, data.values);
      for (const fn of listeners) fn({ data });
    },
    addEventListener(_type, fn) {
      listeners.add(fn);
    },
    removeEventListener(_type, fn) {
      listeners.delete(fn);
    },
  };
}

it('rejects malformed indices, status, padding and counters without partially replacing the cache', async () => {
  for (const dims of [2, 3] as const) {
    const { w } = scene(dims, 2);
    step(w, dt);
    const before = checksum(w);
    for (const mutate of [
      (tail: Float64Array) => {
        tail[0] = NaN;
      },
      (tail: Float64Array) => {
        tail[0] = 1e9;
      },
      (tail: Float64Array) => {
        tail[1] = 2;
      },
      (tail: Float64Array) => {
        tail[2] = 4;
      },
      (tail: Float64Array) => {
        tail[3] = 10000;
      },
      (tail: Float64Array) => {
        tail[4] = 0.5;
      },
      (tail: Float64Array) => {
        tail[3] = tail[3] === 0 ? 1 : 0;
      },
      (tail: Float64Array) => {
        tail[2] = 0;
        tail[3] = 1;
      },
    ]) {
      const bad = local((_job, values) => mutate(values.subarray(-9)));
      const parallel = createParallelStepper([local(), bad], { minPairs: 1 });
      await expect(parallel(w, dt)).rejects.toThrow(/simplex|collision/);
      expect(checksum(w)).toBe(before);
    }
    setContactSimplexCaching(w, false);
    const sizes: number[] = [];
    const make = () =>
      local((job, values) => {
        expect('simplices' in job).toBe(false);
        sizes.push(values.length / job.pairs.length);
      });
    const parallel = createParallelStepper([make(), make()], { minPairs: 1 });
    const baseline = structuredClone(w);
    step(baseline, dt);
    await parallel(w, dt);
    expect(sizes).toEqual([20, 20]);
    expect(checksum(w)).toEqual(checksum(baseline));
  }
});

it('uses edited triangle vertices and capsule ends, skipping smooth support cores and analytic pairs', () => {
  const { w, pairs } = scene(3);
  const { a, b, moving } = pairs[0]!;
  const simplexCache = createContactSimplexCache();
  function run() {
    const hits = findContacts(w, { simplexCache });
    compare(hits, findContacts(w));
    expect(hits.length).toBe(1);
    return simplexCache.stats;
  }
  setColliderShape(w, a, {
    type: 'triangle',
    vertices: [
      [0.9, -2, -1],
      [0.9, 2, -1],
      [0.9, 0, 2],
    ],
  });
  expect(run().entries).toBe(1);
  setPosition(w, moving, [1.1, -0.395, 0.24]);
  expect(run().warmStarts).toBe(1);
  setColliderShape(w, b, { type: 'capsule', radius: 0.16, halfHeight: 0.09 });
  setRotation(w, moving, [Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  expect(run().warmStarts).toBe(0);
  expect(run().warmStarts).toBe(1);
  setRotation(w, moving, [Math.SQRT1_2, 0, 0, -Math.SQRT1_2]);
  expect(run().fallbacks).toBe(1);
  expect(run().warmStarts).toBe(1);
  setPosition(w, moving, [1.12, 0, 0]);
  for (const type of ['cone', 'cylinder'] as const) {
    setColliderShape(w, a, { type, radius: type === 'cone' ? 1.28 : 0.96, halfHeight: 1 });
    expect(run()).toMatchObject({ entries: 0, evaluations: 0 });
  }
  setColliderShape(w, a, { type: 'sphere', radius: 1 });
  expect(run()).toMatchObject({ entries: 0, evaluations: 0 });
}, 30000);

it('rejects stale restored indices and verifies in-range but geometrically stale hints', () => {
  for (const dims of [2, 3] as const) {
    const { w } = scene(dims);
    step(w, dt);
    const baseline = structuredClone(w);
    const store = w.solver.contactSimplices!.pairs;
    const key = [...store.keys()][0]!;
    setContactSimplexCaching(baseline, false);
    step(baseline, dt);
    const saved = snapshot(w);
    for (const [index, fallbacks] of [
      [1e6, 0],
      [0, 1],
    ] as const) {
      restore(w, saved);
      w.solver.contactSimplices!.pairs.set(key, [[index, 0]]);
      step(w, dt);
      expect(getContactSimplexStats(w)).toMatchObject({ entries: 1, fallbacks, warmStarts: 0 });
      setContactSimplexCaching(w, false);
      expect(checksum(w)).toBe(checksum(baseline));
    }
  }
});
