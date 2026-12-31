import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  box2DContactHooks,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  drainEvents,
  findContacts,
  getLinearVelocity,
  getWorldSolverOptions,
  isSleeping,
  resetBroadphaseTree,
  restore,
  setWorldSolverOptions,
  sleepBody,
  snapshot,
  step,
} from '../src/index';

const wasm = createWasmStepper();

describe('getWorldSolverOptions and setWorldSolverOptions', () => {
  for (const dims of [2, 3] as const) {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const ball =
      dims === 2
        ? ({ type: 'circle', radius: 0.5 } as const)
        : ({ type: 'sphere', radius: 0.5 } as const);

    it(`updates sleeping, warmStart, maxLinearSpeed, restitutionThreshold and hitSpeedThreshold live (${dims}D)`, () => {
      const world = createWorld({
        dims,
        gravity: v(0, 0),
        solver: { sleepTime: 0.1 },
      });
      const floor = addBody(world, { type: 'static', position: v(0, -0.5) });
      addCollider(world, floor, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [5, 0.5] }
            : { type: 'box', halfExtents: [5, 0.5, 5] },
        density: 1,
        restitution: 1,
      });
      const body = addBody(world, { type: 'dynamic', position: v(0, 0.5) });
      addCollider(world, body, { shape: ball, density: 1, restitution: 1 });

      // Populate warm-start cache and put body to sleep.
      step(world, 1 / 60);
      expect(world.solver.cache.size).toBeGreaterThan(0);
      sleepBody(world, body);
      expect(isSleeping(world, body)).toBe(true);
      drainEvents(world);

      // Disabling sleep wakes sleepers immediately; disabling warmStart clears cache.
      setWorldSolverOptions(world, {
        sleeping: false,
        warmStart: false,
        maxLinearSpeed: 4,
        restitutionThreshold: 0.1,
        hitSpeedThreshold: 1.5,
      });
      expect(isSleeping(world, body)).toBe(false);
      expect(drainEvents(world).some((e) => e.type === 'wake' && e.body === body)).toBe(true);
      expect(world.solver.cache.size).toBe(0);

      const opts = getWorldSolverOptions(world);
      expect(opts.sleeping).toBe(false);
      expect(opts.warmStart).toBe(false);
      expect(opts.maxLinearSpeed).toBe(4);
      expect(opts.restitutionThreshold).toBe(0.1);
      expect(opts.hitSpeedThreshold).toBe(1.5);

      // Snapshot / restore preserves all updated world options.
      const copy = createWorld({ dims, gravity: v(0, 0) });
      restore(copy, snapshot(world));
      expect(getWorldSolverOptions(copy)).toEqual(opts);

      // Fast free-flying body is clamped to world maxLinearSpeed on both TS and WASM.
      const runClamp = (advance: typeof step) => {
        const w = createWorld({ dims, gravity: v(0, 0), solver: { maxLinearSpeed: 4 } });
        const b = addBody(w, {
          type: 'dynamic',
          mass: 1,
          position: v(0, 0),
          linearVelocity: v(20, 0),
        });
        advance(w, 1 / 60);
        expect(getLinearVelocity(w, b)[0]!).toBeCloseTo(4, 10);
        return checksum(w);
      };
      expect(runClamp(wasm)).toBe(runClamp(step));

      // World-level hitSpeedThreshold emits 'hit' without per-collider threshold.
      const impactWorld = createWorld({
        dims,
        gravity: v(0, 0),
        solver: { hitSpeedThreshold: 1.5 },
      });
      const wall = addBody(impactWorld, { type: 'static', position: v(0, 0) });
      addCollider(impactWorld, wall, { shape: ball, density: 1, restitution: 0.5 });
      const bullet = addBody(impactWorld, {
        type: 'dynamic',
        position: v(1.005, 0),
        linearVelocity: v(-3, 0),
      });
      addCollider(impactWorld, bullet, { shape: ball, density: 1, restitution: 0.5 });
      step(impactWorld, 1 / 60);
      const hits = drainEvents(impactWorld).filter((e) => e.type === 'hit');
      expect(hits).toHaveLength(1);
    });

    it(`accepts maxLinearSpeed in Box${dims}D contact hooks and resets broadphase trees cleanly`, () => {
      const world = createWorld({ dims, gravity: v(0, 0), solver: { broadphase: 'tree' } });
      const a = addBody(world, {
        type: 'dynamic',
        position: v(0, 0),
        linearVelocity: v(15, 0),
      });
      addCollider(world, a, { shape: ball, density: 1 });
      const b = addBody(world, { type: 'static', position: v(0.9, 0) });
      addCollider(world, b, { shape: ball, density: 1 });

      const contactsBefore = findContacts(world);
      expect(contactsBefore).toHaveLength(1);
      resetBroadphaseTree(world);
      expect(findContacts(world)).toHaveLength(1);

      const hooks =
        dims === 2
          ? box2DContactHooks(world, { substeps: 2, maxLinearSpeed: 3 })
          : box3DContactHooks(world, { substeps: 2, maxLinearSpeed: 3 });
      const free = addBody(world, {
        type: 'dynamic',
        mass: 1,
        position: v(0, 5),
        linearVelocity: v(15, 0),
      });
      step(world, 1 / 60, hooks);
      expect(getLinearVelocity(world, free)[0]!).toBeCloseTo(3, 10);
    });
  }

  it('rejects invalid patches atomically without waking sleepers or mutating state', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const b = addBody(world, { type: 'dynamic', mass: 1 });
    sleepBody(world, b);
    const before = checksum(world);

    expect(() => setWorldSolverOptions(world, { maxLinearSpeed: 0 })).toThrow();
    expect(() => setWorldSolverOptions(world, { maxLinearSpeed: -2 })).toThrow();
    expect(() => setWorldSolverOptions(world, { hitSpeedThreshold: -1 })).toThrow();
    expect(() => setWorldSolverOptions(world, { iterations: 0 })).toThrow();
    expect(() => setWorldSolverOptions(world, { sleeping: 'no' as never })).toThrow();
    expect(() => setWorldSolverOptions(world, { unknown: 1 } as never)).toThrow();
    expect(isSleeping(world, b)).toBe(true);
    expect(checksum(world)).toBe(before);
  });
});
