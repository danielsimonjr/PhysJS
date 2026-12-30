import { expect, it } from 'bun:test';
import { Worker } from 'node:worker_threads';
import {
  ActiveHooks,
  SolverFlags,
  createWorld,
  createParallelStepper,
  addBody,
  addCollider,
  getLinearVelocity,
  step,
  checksum,
  drainEvents,
  type StepHooks,
  type ColliderHandle,
} from '../src/index';

it('filters pairs on the host before worker dispatch and preserves response decisions across rejected pairs', async () => {
  const workers = Array.from(
    { length: 2 },
    () => new Worker(new URL('./fixtures/island-worker.ts', import.meta.url))
  );
  try {
    for (const dims of [2, 3] as const) {
      const vec = (x: number) => [x, 0, 0].slice(0, dims);
      const w = createWorld({
        dims,
        gravity: vec(0),
        solver: { broadphase: 'tree', recycleContacts: true },
      });
      const walls = new Map<ColliderHandle, number>();
      const motion = [];
      const material = {
        shape: { type: dims === 2 ? ('circle' as const) : ('sphere' as const), radius: 0.5 },
        density: 1,
        activeHooks: ActiveHooks.ALL,
      };
      for (let i = 0; i < 12; i++) {
        const fixed = addBody(w, { type: 'static', position: vec(4 * i) });
        const mover = addBody(w, {
          type: 'dynamic',
          position: vec(4 * i + 0.999),
          linearVelocity: vec(-1),
        });
        motion.push(mover);
        walls.set(addCollider(w, fixed, material), i);
        addCollider(w, mover, material);
      }
      const seq = structuredClone(w);
      const advance = createParallelStepper(workers, { wasm: dims === 3, minPairs: 1 });
      const calls: number[] = [];
      let jobs = 0,
        solved = 0;
      const hooks: StepHooks = {
        filterContactPair(a, b) {
          const i = walls.get(a) ?? walls.get(b)!;
          calls.push(i);
          return [null, SolverFlags.EMPTY, SolverFlags.COMPUTE_IMPULSE][i % 3]!;
        },
        profile(p) {
          jobs = p.collisionJobs;
          solved = p.solvedPoints;
        },
      };
      step(seq, 0.01, hooks);
      const order = calls.splice(0);
      expect(order).toHaveLength(12);
      await advance(w, 0.01, hooks);
      expect(calls).toEqual(order);
      expect(jobs).toBe(2);
      expect(solved).toBe(4);
      expect(checksum(w)).toBe(checksum(seq));
      expect(drainEvents(w).filter((e) => e.type === 'contactBegin')).toHaveLength(8);
      for (const [i, body] of motion.entries())
        expect(getLinearVelocity(w, body)[0]!).toBeCloseTo(i % 3 === 2 ? 0 : -1, 6);
      const before = checksum(w);
      await expect(
        advance(w, 0.01, {
          filterContactPair() {
            throw Error('aborted');
          },
        })
      ).rejects.toThrow('aborted');
      expect(checksum(w)).toBe(before);
    }
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
});
