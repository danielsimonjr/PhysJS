import { expect, it } from 'bun:test';
import { Worker } from 'node:worker_threads';
import {
  addBody,
  addCollider,
  addJoint,
  step,
  createWorld,
  createParallelStepper,
  createWasmStepper,
  stepWithReports,
  checksum,
  getJointReaction,
  setPosition,
  setKinematicTarget,
  setAxisLocks,
  applyForce,
  runPhysicsJob,
  type PhysicsJob,
  type PhysicsResult,
  type SolverWorker,
  type SolvedContact,
} from '../src/index';

function scene(dims: 2 | 3) {
  const vec = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const w = createWorld({ dims, gravity: vec(0, -10) });
  const floor = addBody(w, { type: 'kinematic-position', position: vec(0, -1) });
  addCollider(w, floor, {
    density: 1,
    shape:
      dims === 2
        ? { type: 'rectangle', halfExtents: [40, 1] }
        : { type: 'box', halfExtents: [40, 1, 5] },
    rollingFriction: 0.03,
    rollingResistance: 0.015,
  });
  const items = [-12, -4, 4, 12].map((x) => {
    const ball = addBody(w, { type: 'dynamic', position: vec(x, 0.5) });
    addCollider(w, ball, {
      density: 1,
      shape: dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 },
    });
    const top = addBody(w, { type: 'dynamic', position: vec(x, 1.5) });
    addCollider(w, top, {
      density: 1,
      shape:
        dims === 2
          ? { type: 'rectangle', halfExtents: [0.5, 0.5] }
          : { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
    });
    const joint = addJoint(w, { bodyA: ball, bodyB: top, anchorA: vec(x, 1), type: 'fixed' });
    return { top, ball, joint };
  });
  setKinematicTarget(w, floor, vec(0.001, -1));
  applyForce(w, items[0]!.top, vec(0.5, -1));
  return { w, items };
}

it('solves independent islands on worker threads with the serial order of reactions and events', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    for (const dims of [2, 3] as const) {
      const { w, items } = scene(dims);
      if (dims === 3) setAxisLocks(w, items[0]!.ball, { rotation: [false, true, true] });
      const serial = structuredClone(w);
      const wasm = dims === 3;
      const reference = wasm ? createWasmStepper() : step;
      const parallel = createParallelStepper(workers, { wasm, minPairs: 2 });
      for (let i = 0; i < 8; i++) {
        const regular: SolvedContact[] = [],
          concurrent: SolvedContact[] = [];
        const hooks = (out: SolvedContact[]) => ({
          preSolve: () => ({ friction: 0.72 }),
          postSolve: (p: SolvedContact) => {
            out.push(p);
          },
        });
        reference(serial, 1 / 120, hooks(regular));
        const report = await parallel(w, 1 / 120, hooks(concurrent));
        expect(report.islands).toBe(4);
        expect(report.collisionJobs).toBe(2);
        expect(report.jobs).toBe(2);
        expect(report.rows).toBeGreaterThan(16);
        expect(concurrent).toEqual(regular);
        expect(concurrent.length).toBeGreaterThan(0);
        for (const { joint } of items)
          expect(getJointReaction(w, joint)).toEqual(getJointReaction(serial, joint));
        expect(checksum(w)).toBe(checksum(serial));
      }
      const expected = stepWithReports(serial, 1 / 120, reference);
      const measured = await stepWithReports(w, 1 / 120, parallel);
      expect(measured).toEqual(expected);
      expect(measured.moves.length).toBeGreaterThan(0);
      expect(measured.contacts.length).toBeGreaterThan(0);
      expect(checksum(w)).toBe(checksum(serial));
    }
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}, 30000);

type Reply = (result: unknown) => void;
function local(run: (job: PhysicsJob, reply: Reply) => void) {
  const listeners = new Set<(e: { data: unknown }) => void>();
  const worker: SolverWorker = {
    postMessage(job) {
      run(structuredClone(job), (data) => {
        for (const fn of listeners) fn({ data });
      });
    },
    addEventListener(_type, fn) {
      listeners.add(fn);
    },
    removeEventListener(_type, fn) {
      listeners.delete(fn);
    },
  };
  return { worker, listeners };
}

it('merges dynamic connections and skips dispatch below the cost threshold', async () => {
  const { w, items } = scene(2);
  const make = () =>
    local((job, respond) => {
      respond(runPhysicsJob(job));
    }).worker;
  const pool = [make(), make(), make(), make()];
  addJoint(w, {
    type: 'distance',
    bodyA: items[1]!.top,
    bodyB: items[2]!.top,
    anchorA: [-4, 1.5],
    anchorB: [4, 1.5],
  });
  const baseline = structuredClone(w);
  const parallel = createParallelStepper(pool);
  step(baseline, 0.01);
  const report = await parallel(w, 0.01);
  expect(report.jobs).toBe(3);
  expect(report.islands).toBe(3);
  expect(checksum(w)).toBe(checksum(baseline));
  const serial = createParallelStepper(pool, { minRows: 1e6 });
  step(baseline, 0.01);
  expect((await serial(w, 0.01)).jobs).toBe(0);
  expect(checksum(w)).toBe(checksum(baseline));
  expect(() => createParallelStepper([])).toThrow();
  expect(() => createParallelStepper([pool[0]!, pool[0]!])).toThrow();
});

it('keeps the original world and releases every listener on failed or stalled jobs', async () => {
  const { w } = scene(3);
  const before = checksum(w);
  let reports = 0;
  const silent = local(() => {});
  const invalid = local(({ id }, reply) =>
    reply({ id, values: new Float64Array([NaN]) } satisfies PhysicsResult)
  );
  const success = local((job, reply) => reply(runPhysicsJob(job)));
  for (const other of [silent, success]) {
    const failed = createParallelStepper([other.worker, invalid.worker], { timeoutMs: 20 });
    await expect(
      failed(w, 0.01, {
        postSolve: () => {
          reports++;
        },
      })
    ).rejects.toThrow();
    expect(checksum(w)).toBe(before);
    expect(other.listeners.size + invalid.listeners.size).toBe(0);
  }
  expect(reports).toBe(0);
});

it('rejects overlapping steps and never overwrites edits made while workers solve', async () => {
  const { w, items } = scene(2);
  const make = () =>
    local((job, reply) => {
      queueMicrotask(() => reply(runPhysicsJob(job)));
    }).worker;
  const parallel = createParallelStepper([make(), make()]);
  const first = parallel(w, 0.01);
  const second = parallel(w, 0.01);
  setPosition(w, items[0]!.top, [10, 12]);
  const edited = checksum(w);
  const results = await Promise.allSettled([first, second]);
  expect(results.every((r) => r.status === 'rejected')).toBe(true);
  expect(checksum(w)).toBe(edited);
  await parallel(w, 0.01);
  expect(w.steps).toBe(1);
});

it('runs over the Web Worker event API and reports the committed solve', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new globalThis.Worker(new URL('./fixtures/web-island-worker.ts', import.meta.url))
  );
  try {
    const { w } = scene(2);
    const reference = structuredClone(w);
    const parallel = createParallelStepper(workers, { minPairs: 2 });
    step(reference, 1 / 120);
    const profiles: unknown[] = [];
    const report = await parallel(w, 1 / 120, {
      profile(p) {
        expect(w.steps).toBe(1);
        profiles.push(p);
      },
    });
    expect(profiles).toHaveLength(1);
    expect(report.collisionJobs).toBe(2);
    expect(profiles[0]).toMatchObject(report);
    expect(report.jobs).toBe(2);
    expect(checksum(w)).toBe(checksum(reference));
  } finally {
    for (const worker of workers) worker.terminate();
  }
}, 30000);

it('replays both friction models on independent rounded impacts with tree search', async () => {
  const make = () => local((job, reply) => reply(runPhysicsJob(job))).worker;
  const parallel = createParallelStepper([make(), make()], { wasm: true, minPairs: 0 });
  for (const frictionModel of ['compression', 'cone'] as const) {
    const w = createWorld({
      dims: 3,
      gravity: [0, 0, 0],
      solver: { frictionModel, broadphase: 'tree', recycleContacts: true },
    });
    for (const x of [-4, 4]) {
      const floor = addBody(w, { type: 'static', position: [x, -0.25, 0] });
      addCollider(w, floor, {
        shape: { type: 'roundedBox', halfExtents: [1, 0.2, 1], borderRadius: 0.05 },
        density: 1,
        restitution: 0.5,
        friction: 0.2,
      });
      const ball = addBody(w, {
        type: 'dynamic',
        position: [x, 0.5, 0],
        linearVelocity: [2, -3, 1],
      });
      addCollider(w, ball, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        restitution: 0.5,
        friction: 0.2,
      });
    }
    const serial = structuredClone(w);
    const advance = createWasmStepper();
    for (let frame = 0; frame < 3; frame++) {
      advance(serial, 1 / 120);
      const report = await parallel(w, 1 / 120);
      if (!frame) expect(report.jobs).toBe(2);
      expect(checksum(w)).toBe(checksum(serial));
    }
  }
});

it('merges out-of-order contact batches around cache hits, sensor filters and negative pairs', async () => {
  const w = createWorld({
    dims: 3,
    gravity: [0, 0, 0],
    solver: { recycleContacts: true, broadphase: 'tree' },
  });
  const bodies = [-6, -2, 2, 6].map((x) => {
    const base = addBody(w, { type: 'static', position: [x, 0, 0] });
    addCollider(w, base, {
      shape: { type: 'box', halfExtents: [1, 1, 1] },
      density: 1,
      sensor: true,
    });
    const body = addBody(w, { type: 'dynamic', position: [x, 1.4, 0] });
    addCollider(w, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    return body;
  });
  const ref = structuredClone(w);
  const sizes: number[] = [];
  const make = (delay: number) =>
    local((job, reply) => {
      if (!('pairs' in job)) throw Error('no sensor constraints expected');
      sizes.push(job.pairs.length);
      setTimeout(() => reply(runPhysicsJob(job)), delay);
    }).worker;
  const workers = [make(6), make(1), make(3)];
  const advance = createParallelStepper(workers, { minPairs: 2 });
  const run = async (jobs: number, recycled: number) => {
    const seen: number[] = [],
      reference: number[] = [];
    step(ref, 0.01, { filter: (m) => !!reference.push(m.colliderB) });
    const report = await advance(w, 0.01, {
      filter: (m) => !!seen.push(m.colliderB),
      profile: (p) => expect(p.recycledManifolds).toBe(recycled),
    });
    expect(report).toMatchObject({ jobs: 0, collisionJobs: jobs });
    expect(seen).toEqual(reference);
    expect(checksum(w)).toEqual(checksum(ref));
  };
  await run(3, 0);
  await run(0, 4);
  for (const world of [w, ref]) {
    setPosition(world, bodies[0]!, [-6, 1.35, 0]);
    // Broad phase overlaps at a corner. Actual shapes are separated.
    setPosition(world, bodies[2]!, [3.4, 1.4, 0]);
  }
  await run(2, 2);
  await run(0, 3);
  expect(sizes).toEqual([1, 1, 2, 1, 1]);
  expect(() => createParallelStepper(workers, { minPairs: -1 })).toThrow();
  expect(() => createParallelStepper(workers, { minPairs: NaN })).toThrow();
});

it('validates narrowphase counts, normals, coordinates and depth before callbacks or commit', async () => {
  const { w } = scene(2);
  const before = checksum(w);
  const good = local((job, reply) => reply(runPhysicsJob(job)));
  let callbacks = 0;
  for (const [slot, value] of [
    [0, 5],
    [0, 1.5],
    [0, 0], // Hides a populated contact and its normal.
    [1, NaN],
    [2, 3],
    [4, 1e20],
    [6, 0.25],
    [7, -100],
    [7, 1e20],
    [19, 1], // Last field in a slot with unused points.
  ] as const) {
    const bad = local((job, reply) => {
      const response = runPhysicsJob(job);
      response.values[slot] = value;
      reply(response);
    });
    const advance = createParallelStepper([good.worker, bad.worker], { minPairs: 0 });
    await expect(
      advance(w, 0.01, {
        filter: () => {
          callbacks++;
          return true;
        },
      })
    ).rejects.toThrow('invalid');
    expect(good.listeners.size + bad.listeners.size).toBe(0);
    expect(checksum(w)).toBe(before);
  }
  expect(callbacks).toBe(0);
});

it('accepts deep and speculative worker contacts at large collider offsets', async () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const fixed = addBody(w, { type: 'static' });
  const shape = { type: 'sphere', radius: 1 } as const;
  for (const x of [-1e10, 1e10]) {
    addCollider(w, fixed, { shape, density: 1, sensor: true, offset: [x, 0, 0] });
    const b = addBody(w, { type: 'dynamic', position: [x, x < 0 ? 0 : 2.01, 0] });
    addCollider(w, b, { shape, density: 1 });
  }
  const make = () => local((job, reply) => reply(runPhysicsJob(job))).worker;
  const advance = createParallelStepper([make(), make()], { minPairs: 2 });
  const reference = structuredClone(w);
  step(reference, 0.01);
  const depths: number[] = [];
  const report = await advance(w, 0.01, {
    filter: (m) => !!depths.push(m.points[0]!.depth),
  });
  expect(report.collisionJobs).toBe(2);
  expect(depths).toHaveLength(2);
  expect(depths[0]).toBeCloseTo(2, 10);
  expect(depths[1]).toBeCloseTo(-0.01, 10);
  expect(checksum(w)).toBe(checksum(reference));
});

it('uses the original island-only worker protocol unless contact generation is requested', async () => {
  const { w } = scene(2);
  const make = () =>
    local((job, reply) => {
      if (!('batch' in job)) throw Error('unexpected job');
      reply(runPhysicsJob(job));
    }).worker;
  const workers = [make(), make()];
  for (const options of [{}, { minPairs: 1000 }]) {
    const advance = createParallelStepper(workers, options);
    await expect(advance(w, 0.01)).resolves.toMatchObject({ jobs: 2, collisionJobs: 0 });
  }
});
