import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyTorque,
  box2DContactHooks,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  drainEvents,
  isSleeping,
  removeJoint,
  restore,
  setBodySolverOptions,
  setPosition,
  sleepBody,
  snapshot,
  step,
  wakeTouching,
  type BodyHandle,
  type World,
} from '../src/index';

const wasm = createWasmStepper();

function run(world: World, steps: number, dt = 1 / 60, advance: typeof step = step) {
  for (let i = 0; i < steps; i++) advance(world, dt);
}

describe('live island-based sleeping', () => {
  for (const dims of [2, 3] as const) {
    it(`keeps a resting body awake while its jointed partner cannot sleep (${dims}D)`, () => {
      const world = createWorld({
        dims,
        gravity: dims === 2 ? [0, 0] : [0, 0, 0],
        solver: { sleepTime: 0.2 },
      });
      const pos = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
      const a = addBody(world, { type: 'dynamic', mass: 1, position: pos(0) });
      const b = addBody(world, { type: 'dynamic', mass: 1, position: pos(2) });
      setBodySolverOptions(world, b, { canSleep: false });
      const joint = addJoint(world, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: pos(0),
        anchorB: pos(2),
        restLength: 2,
      });

      run(world, 30, 1 / 60);
      expect(isSleeping(world, b)).toBe(false);
      expect(isSleeping(world, a)).toBe(false);

      // Removing the joint splits the island so `a` can now fall asleep on its own.
      removeJoint(world, joint);
      run(world, 20, 1 / 60);
      expect(isSleeping(world, a)).toBe(true);
      expect(isSleeping(world, b)).toBe(false);
    });

    it(`puts a jointed island to sleep together on the same step once all members rest (${dims}D)`, () => {
      const world = createWorld({
        dims,
        gravity: dims === 2 ? [0, 0] : [0, 0, 0],
        solver: { sleepTime: 0.15 },
      });
      const pos = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
      const a = addBody(world, { type: 'dynamic', mass: 1, position: pos(0) });
      const b = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        position: pos(2),
      });
      setBodySolverOptions(world, a, { sleepTime: 0.05 });
      setBodySolverOptions(world, b, { sleepTime: 0.15 });
      addJoint(world, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: pos(0),
        anchorB: pos(2),
        restLength: 2,
      });

      // Keep b moving briefly while a is nearly still.
      for (let i = 0; i < 6; i++) {
        applyTorque(world, b, dims === 2 ? [5] : [0, 0, 5]);
        step(world, 1 / 60);
      }
      expect(isSleeping(world, a)).toBe(false);
      expect(isSleeping(world, b)).toBe(false);

      // Stop b and step until sleep occurs; both must transition on the exact same step.
      const zero = dims === 2 ? [0, 0] : [0, 0, 0];
      const worldCopy = createWorld({
        dims,
        gravity: zero,
        solver: { sleepTime: 0.15 },
      });
      const c1 = addBody(worldCopy, { type: 'dynamic', mass: 1, position: pos(0) });
      const c2 = addBody(worldCopy, { type: 'dynamic', mass: 1, position: pos(2) });
      setBodySolverOptions(worldCopy, c1, { sleepTime: 0.05 });
      setBodySolverOptions(worldCopy, c2, { sleepTime: 0.2 });
      addJoint(worldCopy, {
        type: 'distance',
        bodyA: c1,
        bodyB: c2,
        anchorA: pos(0),
        anchorB: pos(2),
        restLength: 2,
      });

      for (let i = 0; i < 9; i++) {
        step(worldCopy, 1 / 60);
        // c1 has rested > 0.05 s, but c2 needs 0.2 s, so neither sleeps yet.
        expect(isSleeping(worldCopy, c1)).toBe(false);
        expect(isSleeping(worldCopy, c2)).toBe(false);
      }
      drainEvents(worldCopy);
      for (let i = 0; i < 5; i++) {
        step(worldCopy, 1 / 60);
        const slept = drainEvents(worldCopy).filter((e) => e.type === 'sleep');
        if (slept.length > 0) {
          expect(slept.map((e) => e.body)).toEqual([c1, c2]);
          expect(isSleeping(worldCopy, c1)).toBe(true);
          expect(isSleeping(worldCopy, c2)).toBe(true);
          break;
        }
      }
      expect(isSleeping(worldCopy, c1)).toBe(true);
      expect(isSleeping(worldCopy, c2)).toBe(true);
    });

    it(`keeps a resting contact stack awake while an upper crate cannot sleep, without merging across a static floor (${dims}D)`, () => {
      const box = (hx: number, hy: number) =>
        dims === 2
          ? ({ type: 'rectangle', halfExtents: [hx, hy] } as const)
          : ({ type: 'box', halfExtents: [hx, hy, hx] } as const);
      const pos = (x: number, y: number) => (dims === 2 ? [x, y] : [x, y, 0]);

      const runTrial = (advance: typeof step, substepped: boolean) => {
        const world = createWorld({ dims, solver: { sleepTime: 0.15 } });
        const floor = addBody(world, { type: 'static', position: pos(0, -0.5) });
        addCollider(world, floor, { shape: box(10, 0.5), density: 1 });

        // Stack 1: bottom (can sleep) + top (cannot sleep)
        const bottom = addBody(world, { type: 'dynamic', position: pos(-2, 0.5) });
        addCollider(world, bottom, { shape: box(0.5, 0.5), density: 1 });
        const top = addBody(world, { type: 'dynamic', position: pos(-2, 1.5) });
        addCollider(world, top, { shape: box(0.5, 0.5), density: 1 });
        setBodySolverOptions(world, top, { canSleep: false });

        // Stack 2 on the same static floor: independent isolated crate
        const solo = addBody(world, { type: 'dynamic', position: pos(3, 0.5) });
        addCollider(world, solo, { shape: box(0.5, 0.5), density: 1 });

        const hooks = substepped
          ? dims === 2
            ? box2DContactHooks(world, { substeps: 4 })
            : box3DContactHooks(world, { substeps: 4 })
          : undefined;
        for (let i = 0; i < 40; i++) advance(world, 1 / 60, hooks);

        expect(isSleeping(world, top)).toBe(false);
        expect(isSleeping(world, bottom)).toBe(false);
        // Static floor does not merge stack 1 with solo.
        expect(isSleeping(world, solo)).toBe(true);
        return checksum(world);
      };

      const tsHash = runTrial(step, false);
      expect(runTrial(wasm, false)).toBe(tsHash);
      const subTsHash = runTrial(step, true);
      expect(runTrial(wasm, true)).toBe(subTsHash);
    });

    it(`does not merge sleep islands through sensors or filter joints (${dims}D)`, () => {
      const world = createWorld({
        dims,
        gravity: dims === 2 ? [0, 0] : [0, 0, 0],
        solver: { sleepTime: 0.1 },
      });
      const pos = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
      const sphere =
        dims === 2
          ? ({ type: 'circle', radius: 1 } as const)
          : ({ type: 'sphere', radius: 1 } as const);

      const awake = addBody(world, { type: 'dynamic', position: pos(0) });
      addCollider(world, awake, { shape: sphere, density: 1 });
      setBodySolverOptions(world, awake, { canSleep: false });

      const sensorPeer = addBody(world, { type: 'dynamic', position: pos(0.5) });
      addCollider(world, sensorPeer, { shape: sphere, density: 1, sensor: true });

      const filterPeer = addBody(world, { type: 'dynamic', mass: 1, position: pos(5) });
      addJoint(world, {
        type: 'filter',
        bodyA: awake,
        bodyB: filterPeer,
        anchorA: pos(0),
        anchorB: pos(5),
      });

      run(world, 15, 1 / 60);
      expect(isSleeping(world, awake)).toBe(false);
      expect(isSleeping(world, sensorPeer)).toBe(true);
      expect(isSleeping(world, filterPeer)).toBe(true);
    });
  }
});

describe('wakeTouching', () => {
  for (const dims of [2, 3] as const) {
    it(`wakes touching sleeping stacks and jointed islands in ${dims}D`, () => {
      const box = (hx: number, hy: number) =>
        dims === 2
          ? ({ type: 'rectangle', halfExtents: [hx, hy] } as const)
          : ({ type: 'box', halfExtents: [hx, hy, hx] } as const);
      const pos = (x: number, y: number) => (dims === 2 ? [x, y] : [x, y, 0]);

      const world = createWorld({ dims, solver: { sleepTime: 0.1 } });
      const floor = addBody(world, { type: 'static', position: pos(0, -0.5) });
      addCollider(world, floor, { shape: box(10, 0.5), density: 1 });

      const bottom = addBody(world, { type: 'dynamic', position: pos(0, 0.5) });
      addCollider(world, bottom, { shape: box(0.5, 0.5), density: 1 });
      const top = addBody(world, { type: 'dynamic', position: pos(0, 1.5) });
      addCollider(world, top, { shape: box(0.5, 0.5), density: 1 });

      // Jointed neighbor linked to `top` (not touching floor directly).
      const side = addBody(world, { type: 'dynamic', mass: 1, position: pos(2, 1.5) });
      addJoint(world, {
        type: 'distance',
        bodyA: top,
        bodyB: side,
        anchorA: pos(0, 1.5),
        anchorB: pos(2, 1.5),
        restLength: 2,
      });

      // Unrelated sleeping body far from floor.
      const distant = addBody(world, { type: 'dynamic', mass: 1, position: pos(0, 10) });

      // Sensor overlapping floor should not be woken.
      const sensorBody = addBody(world, { type: 'dynamic', position: pos(-4, 0) });
      addCollider(world, sensorBody, { shape: box(0.5, 0.5), density: 1, sensor: true });

      run(world, 30, 1 / 60);
      sleepBody(world, bottom);
      sleepBody(world, top);
      sleepBody(world, side);
      sleepBody(world, distant);
      sleepBody(world, sensorBody);
      drainEvents(world);

      // Direct-only mode wakes only `bottom`.
      const saved = snapshot(world);
      const direct = wakeTouching(world, floor, { propagate: false });
      expect(direct).toEqual([bottom]);
      expect(isSleeping(world, bottom)).toBe(false);
      expect(isSleeping(world, top)).toBe(true);
      expect(isSleeping(world, side)).toBe(true);
      expect(isSleeping(world, sensorBody)).toBe(true);
      expect(isSleeping(world, distant)).toBe(true);

      // Default propagate: true wakes the entire connected sleeping island.
      restore(world, saved);
      drainEvents(world);
      const woken = wakeTouching(world, floor);
      expect(woken).toEqual([bottom, top, side]);
      expect(isSleeping(world, bottom)).toBe(false);
      expect(isSleeping(world, top)).toBe(false);
      expect(isSleeping(world, side)).toBe(false);
      expect(isSleeping(world, sensorBody)).toBe(true);
      expect(isSleeping(world, distant)).toBe(true);
      expect(
        drainEvents(world)
          .filter((e) => e.type === 'wake')
          .map((e) => e.body)
      ).toEqual([bottom, top, side]);

      // Moving the floor away still wakes sleepers remembered in `touching`.
      restore(world, saved);
      setPosition(world, floor, pos(0, -5));
      drainEvents(world);
      expect(wakeTouching(world, floor)).toEqual([bottom, top, side]);

      // Filter callback can veto waking.
      restore(world, saved);
      expect(wakeTouching(world, floor, { filter: () => false })).toEqual([]);
      expect(isSleeping(world, bottom)).toBe(true);
    });
  }

  it('validates arguments and detects fresh geometric contacts before the next step', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'static', position: [0, 0] });
    addCollider(world, a, { shape: { type: 'circle', radius: 1 }, density: 1 });
    const b = addBody(world, { type: 'dynamic', position: [5, 0] });
    addCollider(world, b, { shape: { type: 'circle', radius: 1 }, density: 1 });
    sleepBody(world, b);
    // Teleport static body next to sleeping b without stepping.
    setPosition(world, a, [4, 0]);
    expect(wakeTouching(world, a)).toEqual([b]);
    expect(isSleeping(world, b)).toBe(false);

    expect(() => wakeTouching(world, 9999 as BodyHandle)).toThrow();
    expect(() => wakeTouching(world, a, { bad: true } as never)).toThrow();
    expect(() => wakeTouching(world, a, { propagate: 'yes' as never })).toThrow();
  });
});
