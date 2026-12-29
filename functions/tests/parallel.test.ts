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
  checksum,
  getJointReaction,
  setPosition,
  setKinematicTarget,
  applyForce,
  solveIslandJob,
  type IslandJob,
  type IslandResult,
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
      const serial = structuredClone(w);
      const wasm = dims === 3;
      const reference = wasm ? createWasmStepper() : step;
      const parallel = createParallelStepper(workers, { wasm });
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
        expect(report.jobs).toBe(2);
        expect(report.rows).toBeGreaterThan(16);
        expect(concurrent).toEqual(regular);
        expect(concurrent.length).toBeGreaterThan(0);
        for (const { joint } of items)
          expect(getJointReaction(w, joint)).toEqual(getJointReaction(serial, joint));
        expect(checksum(w)).toBe(checksum(serial));
      }
    }
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}, 30000);

type Reply = (result: unknown) => void;
function local(run: (job: IslandJob, reply: Reply) => void) {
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
      respond(solveIslandJob(job));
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
    reply({ id, values: new Float64Array([NaN]) } satisfies IslandResult)
  );
  const success = local((job, reply) => reply(solveIslandJob(job)));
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
      queueMicrotask(() => reply(solveIslandJob(job)));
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
    const parallel = createParallelStepper(workers);
    step(reference, 1 / 120);
    const profiles: unknown[] = [];
    const report = await parallel(w, 1 / 120, {
      profile(p) {
        expect(w.steps).toBe(1);
        profiles.push(p);
      },
    });
    expect(profiles).toHaveLength(1);
    expect(profiles[0]).toMatchObject(report);
    expect(report.jobs).toBe(2);
    expect(checksum(w)).toBe(checksum(reference));
  } finally {
    for (const worker of workers) worker.terminate();
  }
}, 30000);

it('replays both friction models on independent rounded impacts with tree search', async () => {
  const make = () => local((job, reply) => reply(solveIslandJob(job))).worker;
  const parallel = createParallelStepper([make(), make()], { wasm: true });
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
