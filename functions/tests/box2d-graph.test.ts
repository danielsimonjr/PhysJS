import { expect, it } from 'bun:test';
import {
  checksum,
  snapshot,
  restore,
  createWasmStepper,
  createParallelStepper,
  runPhysicsJob,
  type SolverWorker,
  setBodyEnabled,
  removeJoint,
  addBody,
  addCollider,
  addJoint,
  box2DContactHooks,
  box2DJointEvents,
  createWorld,
  step,
  getJointReaction,
  getPosition,
  getAngularVelocity,
  getLinearVelocity,
} from '../src/index';
import { readFileSync } from 'node:fs';
import { makeDrive } from './fixtures/box2d-drives';
import { make, scenes } from './fixtures/box2d-scenes';
const native = readFileSync(new URL('./fixtures/box2d-graph.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
for (const [id, [kind]] of scenes.slice(0, 16).entries()) {
  it(
    'matches Box2D 3.2.0 mixed ' + kind + ' constraint schedule and loads in scene ' + id,
    () => {
      let digest: string | undefined;
      const rows = native.filter((row) => row[0] === id);
      expect(rows).toHaveLength(10);
      for (const [run, advance] of steppers.entries()) {
        const { w, b, joint, second, thresholds } = make(id);
        const hooks = box2DContactHooks(w);
        for (const row of rows) {
          if (run > 0 && row[1] === 6) {
            const events = box2DJointEvents(w);
            restore(w, snapshot(w));
            expect(box2DJointEvents(w)).toEqual(events);
          }
          advance(w, 0.01, hooks);
          const report = getJointReaction(w, joint);
          const event = box2DJointEvents(w, thresholds).reduce(
            (mask, p) => mask | (p.joint === joint ? 1 : 2),
            0
          );
          const mask = [...w.solver.box2D!.colors.values()].reduce((s, n) => s | (1 << n), 0);
          expect(mask).toBe(row[2]!);
          expect(event).toBe(row[3]!);
          const pivot = id === 9;
          const tolerance = pivot ? 0.009 : 0.001;
          for (const [k, v] of report.force.entries())
            expect(Math.abs(v - row[4 + k]!)).toBeLessThan(tolerance);
          expect(Math.abs(report.torque[0]! - row[6]!)).toBeLessThan(0.0004);
          if (second)
            expect(Math.abs(getJointReaction(w, second).force[0]! - row[22]!)).toBeLessThan(
              tolerance
            );
          for (const [j, handle] of b.slice(1).entries()) {
            const pos = getPosition(w, handle),
              vel = getLinearVelocity(w, handle),
              omega = getAngularVelocity(w, handle).at(-1)!;
            const first = 7 + 5 * j;
            for (let k = 0; k < 2; k++) {
              expect(Math.abs(pos[k]! - row[first + k]!)).toBeLessThan(pivot ? 0.000012 : 0.000002);
              expect(Math.abs(vel[k]! - row[first + 2 + k]!)).toBeLessThan(
                pivot ? 0.00012 : 0.00002
              );
            }
            expect(Math.abs(omega - row[first + 4]!)).toBeLessThan(pivot ? 0.00016 : 0.00004);
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toEqual(digest);
      }
    },
    60000
  );
}

it('only selects ordered mixed constraints on request and reports bias before relaxation', () => {
  const { w, joint, thresholds } = make(1);
  const original = structuredClone(w);
  const hooks = box2DContactHooks(w);
  expect(checksum(w)).toBe(checksum(original));
  const plain = structuredClone(w);
  for (let i = 0; i < 3; i++) {
    step(w, 0.01, hooks);
    step(original, 0.01);
    step(plain, 0.01, {});
  }
  expect(checksum(plain)).toBe(checksum(original));
  expect(plain.solver.box2D).toBeUndefined();
  expect(box2DJointEvents(plain)).toEqual([]);
  // The native trial reports frame 3 even though the final force is below 20 N.
  const [event] = box2DJointEvents(w, thresholds);
  expect(event!.force).toBeCloseTo(46.382, 2);
  expect(event!.step).toBe(3);
  expect(Math.hypot(...getJointReaction(w, joint).force)).toBeCloseTo(11.085, 2);
  expect(box2DJointEvents(w, new Map([[joint, { forceThreshold: event!.force }]]))).toEqual([
    event!,
  ]);
  expect(box2DJointEvents(w, new Map([[joint, { torqueThreshold: 0 }]]))).toEqual([event!]);
  // Baseline before ordered scheduling was introduced, measured at c24ddcd.
  expect(getJointReaction(plain, joint).force[0]).toBeCloseTo(-0.535769754675411, 11);
  step(w, 0.01);
  expect(box2DJointEvents(w)).toEqual([]);
  expect(w.solver.box2D).toBeUndefined();
});

it('retains surviving colors and never revives a detached or disabled joint', () => {
  const { w, b, joint, second } = make(12);
  const hooks = box2DContactHooks(w);
  step(w, 0.01, hooks);
  expect(box2DJointEvents(w).map((e) => e.joint)).toEqual([joint, second!]);
  removeJoint(w, second!);
  setBodyEnabled(w, b[3]!, false);
  step(w, 0.01, hooks);
  expect(box2DJointEvents(w).map((e) => e.joint)).toEqual([joint]);
  // The contact still occupies color 1 after the neighboring joint leaves 0.
  expect([...w.solver.box2D!.colors.values()].sort((a, b) => a - b)).toEqual([1, 22]);
  setBodyEnabled(w, b[1]!, false);
  step(w, 0.01, hooks);
  expect(box2DJointEvents(w)).toEqual([]);
  expect(w.solver.box2D!.colors.size).toBe(0);
});

it('checks incompatible worlds, edited constraints and subscriptions before stepping', () => {
  const { w, b, joint } = make(0);
  const hooks = box2DContactHooks(w);
  expect(() => box2DContactHooks(createWorld({ dims: 3 }))).toThrow();
  expect(() =>
    box2DContactHooks(createWorld({ dims: 2, solver: { frictionModel: 'cone' } }))
  ).toThrow();
  expect(() => box2DContactHooks(w, { hertz: -1 })).toThrow();
  expect(() => box2DJointEvents(w, new Map([[joint, { forceThreshold: NaN }]]))).toThrow();
  expect(() => box2DJointEvents(w, new Map([[joint, {}]]))).toThrow();
  addJoint(w, {
    type: 'rope',
    bodyA: b[0]!,
    bodyB: b[2]!,
    anchorA: [0, 0],
    anchorB: [2, 0],
    maxLength: 3,
  });
  const saved = checksum(w);
  expect(() => step(w, 0.01, hooks)).toThrow(/unsupported joint/);
  expect(checksum(w)).toBe(saved);
});

for (const [name, substeps] of [
  ['fixed', 1],
  ['fixed', 4],
  ['motor', 1],
  ['motor', 4],
  ['pogo', 1],
  ['pogo', 4],
] as const)
  it(
    'keeps ' +
      name +
      ' ordinals across structured-clone collision and island jobs with substeps ' +
      substeps,
    async () => {
      const { w } = name === 'fixed' ? make(12) : makeDrive(name === 'motor' ? 8 : 12);
      const h = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: [0, 5],
        linearVelocity: [0, -2],
      });
      const base = addBody(w, { type: 'static', position: [0, 4] });
      for (const b of [h, base])
        addCollider(w, b, { density: 1, shape: { type: 'circle', radius: 0.5 } });
      const expected = structuredClone(w);
      const hooks = box2DContactHooks(w, { substeps });
      function worker(): SolverWorker {
        const listeners = new Set<(e: { data: unknown }) => void>();
        return {
          postMessage(job) {
            const data = structuredClone(runPhysicsJob(structuredClone(job)));
            for (const fn of listeners) fn({ data });
          },
          addEventListener(_kind, fn) {
            listeners.add(fn);
          },
          removeEventListener(_kind, fn) {
            listeners.delete(fn);
          },
        };
      }
      const advance = createParallelStepper([worker(), worker()], { minPairs: 1 });
      for (let i = 0; i < 5; i++) {
        step(expected, 0.01, hooks);
        const report = await advance(w, 0.01, hooks);
        expect(report.jobs).toBeGreaterThan(0);
        expect(report.collisionJobs).toBeGreaterThan(0);
        expect(checksum(w)).toBe(checksum(expected));
      }
    },
    60000
  );

it('reads the relaxed force along a turned tether and clears its bias with zero tuning', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(w, { type: 'static' });
  const b = addBody(w, { type: 'dynamic', mass: 1, position: [1, 0], linearVelocity: [-1, 2] });
  const joint = addJoint(w, {
    type: 'distance',
    bodyA: a,
    bodyB: b,
    anchorA: [0, 0],
    anchorB: [1, 0],
    restLength: 1,
  });
  step(w, 0.01, {
    ...box2DContactHooks(w),
    jointResponse: new Map([[joint, { hertz: 0, dampingRatio: 2 }]]),
  });
  const [x, y] = getPosition(w, b);
  const { force } = getJointReaction(w, joint);
  expect(force[0]).toBeGreaterThan(80);
  expect(force[0]! * y! - force[1]! * x!).toBeCloseTo(0, 12);
  expect(box2DJointEvents(w)[0]!.force).toBe(0);
});

it('runs the overflow color first and never shares a regular color at a dynamic hub', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const hub = addBody(w, { type: 'dynamic', mass: 1 });
  for (let i = 1; i <= 23; i++) {
    const link = addBody(w, {
      type: 'dynamic',
      mass: 1,
      position: [i, 0],
      linearVelocity: [i === 23 ? -1 : 0, 0],
    });
    addJoint(w, { type: 'distance', bodyA: hub, bodyB: link, anchorA: [0, 0], anchorB: [i, 0] });
  }
  step(w, 0.01, box2DContactHooks(w));
  const colors = [...w.solver.box2D!.colors.values()];
  expect(colors.filter((c) => c === 23)).toHaveLength(3);
  expect(new Set(colors).size).toBe(21);
  // The last spoke impacts in overflow. Joint 1 sees the transmitted load.
  expect(box2DJointEvents(w)[0]!.force).toBeGreaterThan(1);
});

it('clears the warm joint impulse when a body reconnects between steps', () => {
  const { w, b, joint } = make(1);
  const hooks = box2DContactHooks(w);
  step(w, 0.01, hooks);
  expect(w.solver.box2D!.joints.get(joint)!.impulses.some(Boolean)).toBe(true);
  setBodyEnabled(w, b[1]!, false);
  setBodyEnabled(w, b[1]!, true);
  const fresh = structuredClone(w);
  fresh.solver.box2D!.joints.delete(joint);
  step(w, 0.01, hooks);
  step(fresh, 0.01, hooks);
  expect(checksum(w)).toBe(checksum(fresh));
});
