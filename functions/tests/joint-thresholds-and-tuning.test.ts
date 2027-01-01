import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import type { JointHandle, JointThresholdEvent, PhysicsEvent, Scenario } from '../src/index';
import {
  addBody,
  addCollider,
  addJoint,
  box2DContactHooks,
  box2DJointEvents,
  box3DContactHooks,
  box3DJointEvents,
  checksum,
  createParallelStepper,
  createWasmStepper,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  isSleeping,
  loadScenario,
  removeJoint,
  restore,
  runPhysicsJob,
  serializeScenario,
  setBodyEnabled,
  setBodySolverOptions,
  setJointConstraintTuning,
  setJointEnabled,
  setJointEventThresholds,
  setJointForceThreshold,
  setJointTorqueThreshold,
  sleepBody,
  snapshot,
  step,
  stepWithReports,
  type SolverWorker,
} from '../src/index';
import { makeDrive } from './fixtures/box2d-drives';
import { make as makeBox3D } from './fixtures/box3d-graph';

const box2DLines = readFileSync(new URL('./fixtures/box2d-drives.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));

const box3DLines = readFileSync(new URL('./fixtures/box3d-graph.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

function jointThresholdsOf(events: readonly PhysicsEvent[]): JointThresholdEvent[] {
  return events.filter((e): e is JointThresholdEvent => e.type === 'jointThreshold');
}

function makeWorker(): SolverWorker {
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

describe('live jointThreshold events against Box2D 3.2.0 and Box3D 0.1.0 references', () => {
  for (const id of [0, 1, 5, 8, 10, 15, 16, 18]) {
    it(`matches Box2D 3.2.0 reference threshold counts and substeps for drive scene ${id}`, () => {
      for (const substeps of [1, 4]) {
        const rows = box2DLines.filter((r) => r[0] === id && r[1] === substeps);
        expect(rows).toHaveLength(10);
        let digest: string | undefined;
        for (const advance of steppers) {
          const { w, joint, thresholds } = makeDrive(id);
          const cfg = thresholds.get(joint)!;
          setJointEventThresholds(w, joint, cfg);
          const hooks = box2DContactHooks(w, { substeps });
          for (const row of rows) {
            advance(w, 0.01, hooks);
            const live = jointThresholdsOf(drainEvents(w));
            const polled = box2DJointEvents(w, thresholds);
            expect(live).toHaveLength(row[4]!);
            expect(live.map((e) => e.joint)).toEqual(polled.map((e) => e.joint));
            if (live[0]) {
              const expected = polled[0]!;
              const rec = getJoint(w, joint)!;
              expect(live[0].joint).toBe(joint);
              expect(live[0].bodyA).toBe(rec.bodyA);
              expect(live[0].bodyB).toBe(rec.bodyB);
              expect(live[0].force).toBe(expected.force);
              expect(live[0].torque).toBe(expected.torque);
              expect(live[0].substep ?? 1).toBe(row[5]!);
              if (substeps > 1) expect(live[0].substep).toBe(row[5]!);
              else expect(live[0].substep).toBeUndefined();
            }
          }
          digest ??= checksum(w);
          expect(checksum(w)).toBe(digest);
        }
      }
    });
  }

  // Scene 9 (`parallel` joint) is omitted here because live `jointThreshold` reports physical
  // torque rather than Box3D's native torque convention (see `box3d-graph.test.ts`).
  for (const id of [0, 1, 4, 6, 7, 8, 10, 15, 18, 19]) {
    it(`matches Box3D 0.1.0 reference threshold events for graph scene ${id}`, () => {
      const rows = box3DLines.filter((r) => r[0] === id);
      expect(rows).toHaveLength(10);
      let digest: string | undefined;
      for (const advance of steppers) {
        const { w, joint, substeps, thresholds } = makeBox3D(id);
        for (const [handle, cfg] of thresholds) setJointEventThresholds(w, handle, cfg);
        const hooks = box3DContactHooks(w, { orderedJoints: true, substeps, recycleSolids: true });
        for (const row of rows) {
          advance(w, 0.01, hooks);
          const live = jointThresholdsOf(drainEvents(w));
          const polled = box3DJointEvents(w, thresholds);
          const mask = live.reduce((s, e) => s | (e.joint === joint ? 1 : 2), 0);
          expect(mask).toBe(row[4]!);
          expect(live.map((e) => e.joint)).toEqual(
            polled.map((e) => e.joint).sort((a, b) => a - b)
          );
          for (const e of live) {
            const match = polled.find((p) => p.joint === e.joint)!;
            const rec = getJoint(w, e.joint)!;
            expect(e.bodyA).toBe(rec.bodyA);
            expect(e.bodyB).toBe(rec.bodyB);
            expect(e.force).toBe(match.force);
            expect(e.torque).toBe(match.torque);
            if (substeps > 1) expect(e.substep).toBe(match.substep);
            else expect(e.substep).toBeUndefined();
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    });
  }
});

describe('live stored joint constraint tuning (constraintHertz / constraintDampingRatio)', () => {
  it('matches hooks.jointResponse bit-identically in 2D and 3D and allows hook override and reset', () => {
    for (const dims of [2, 3] as const) {
      const makePair = (withStored: boolean) => {
        const w = createWorld({
          dims,
          gravity: dims === 2 ? [0, -9.81] : [0, -9.81, 0],
          solver: { sleeping: false },
        });
        const a = addBody(w, { type: 'static', position: dims === 2 ? [0, 0] : [0, 0, 0] });
        const b = addBody(w, {
          type: 'dynamic',
          mass: 2,
          position: dims === 2 ? [1.2, 0] : [1.2, 0, 0],
          linearVelocity: dims === 2 ? [0, -1] : [0, -1, 0.4],
        });
        const j = addJoint(w, {
          type: 'fixed',
          bodyA: a,
          bodyB: b,
          anchorA: dims === 2 ? [0, 0] : [0, 0, 0],
          anchorB: dims === 2 ? [1, 0] : [1, 0, 0],
          ...(withStored && { constraintHertz: 4, constraintDampingRatio: 0.5 }),
        });
        return { w, b, j };
      };

      const stored = makePair(true);
      const viaHook = makePair(false);
      const viaSetter = makePair(false);
      setJointConstraintTuning(viaSetter.w, viaSetter.j, { hertz: 4, dampingRatio: 0.5 });

      const hookMap = new Map([[viaHook.j, { hertz: 4, dampingRatio: 0.5 }]]);
      for (let i = 0; i < 8; i++) {
        step(stored.w, 1 / 60);
        step(viaHook.w, 1 / 60, { jointResponse: hookMap });
        step(viaSetter.w, 1 / 60);
      }
      expect(checksum(stored.w)).toBe(checksum(viaSetter.w));
      expect(getPosition(stored.w, stored.b)).toEqual(getPosition(viaHook.w, viaHook.b));
      expect(getRotation(stored.w, stored.b)).toEqual(getRotation(viaHook.w, viaHook.b));
      expect(getLinearVelocity(stored.w, stored.b)).toEqual(
        getLinearVelocity(viaHook.w, viaHook.b)
      );
      expect(getAngularVelocity(stored.w, stored.b)).toEqual(
        getAngularVelocity(viaHook.w, viaHook.b)
      );
      expect(getJointReaction(stored.w, stored.j)).toEqual(getJointReaction(viaHook.w, viaHook.j));

      // Explicit hooks.jointResponse overrides stored tuning.
      const overridden = makePair(true);
      const explicitOnly = makePair(false);
      const overrideMap = (j: JointHandle) => new Map([[j, { hertz: 12, dampingRatio: 1.5 }]]);
      for (let i = 0; i < 5; i++) {
        step(overridden.w, 1 / 60, { jointResponse: overrideMap(overridden.j) });
        step(explicitOnly.w, 1 / 60, { jointResponse: overrideMap(explicitOnly.j) });
      }
      expect(getPosition(overridden.w, overridden.b)).toEqual(
        getPosition(explicitOnly.w, explicitOnly.b)
      );
      expect(getLinearVelocity(overridden.w, overridden.b)).toEqual(
        getLinearVelocity(explicitOnly.w, explicitOnly.b)
      );
      expect(getJointReaction(overridden.w, overridden.j)).toEqual(
        getJointReaction(explicitOnly.w, explicitOnly.j)
      );

      // Clearing stored tuning reverts to solver defaults.
      const cleared = makePair(true);
      const plain = makePair(false);
      setJointConstraintTuning(cleared.w, cleared.j, undefined);
      expect(getJoint(cleared.w, cleared.j)!.constraintHertz).toBeUndefined();
      expect(getJoint(cleared.w, cleared.j)!.constraintDampingRatio).toBeUndefined();
      for (let i = 0; i < 5; i++) {
        step(cleared.w, 1 / 60);
        step(plain.w, 1 / 60);
      }
      expect(checksum(cleared.w)).toBe(checksum(plain.w));
    }
  });

  it('uses stored tuning in ordered Box2D and Box3D graphs and matches hooks.jointResponse', () => {
    const a2 = makeDrive(0);
    const b2 = makeDrive(0);
    setJointConstraintTuning(a2.w, a2.joint, { hertz: 15, dampingRatio: 0.7 });
    const h2a = box2DContactHooks(a2.w, { substeps: 4 });
    const h2b = {
      ...box2DContactHooks(b2.w, { substeps: 4 }),
      jointResponse: new Map([[b2.joint, { hertz: 15, dampingRatio: 0.7 }]]),
    };
    for (let i = 0; i < 5; i++) {
      step(a2.w, 0.01, h2a);
      step(b2.w, 0.01, h2b);
    }
    expect(getJointReaction(a2.w, a2.joint)).toEqual(getJointReaction(b2.w, b2.joint));
    expect(getPosition(a2.w, a2.handles[1]!)).toEqual(getPosition(b2.w, b2.handles[1]!));
    expect(getLinearVelocity(a2.w, a2.handles[1]!)).toEqual(
      getLinearVelocity(b2.w, b2.handles[1]!)
    );

    const a3 = makeBox3D(1);
    const b3 = makeBox3D(1);
    setJointConstraintTuning(a3.w, a3.joint, { hertz: 12, dampingRatio: 0.8 });
    const h3a = box3DContactHooks(a3.w, { orderedJoints: true, substeps: 4 });
    const h3b = {
      ...box3DContactHooks(b3.w, { orderedJoints: true, substeps: 4 }),
      jointResponse: new Map([[b3.joint, { hertz: 12, dampingRatio: 0.8 }]]),
    };
    for (let i = 0; i < 5; i++) {
      step(a3.w, 0.01, h3a);
      step(b3.w, 0.01, h3b);
    }
    expect(getJointReaction(a3.w, a3.joint)).toEqual(getJointReaction(b3.w, b3.joint));
    expect(getPosition(a3.w, a3.b[1]!)).toEqual(getPosition(b3.w, b3.b[1]!));
    expect(getLinearVelocity(a3.w, a3.b[1]!)).toEqual(getLinearVelocity(b3.w, b3.b[1]!));
    expect(getAngularVelocity(a3.w, a3.b[1]!)).toEqual(getAngularVelocity(b3.w, b3.b[1]!));
  });
});

describe('live jointThreshold events across solvers, joint types, lifecycle and errors', () => {
  it('emits on ordinary step, WASM, parallel stepper, stepWithReports, and non-ordered Box3D substeps', async () => {
    const build = () => {
      const w = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
      const ground = addBody(w, { type: 'static', position: [0, 0, 0] });
      const pend = addBody(w, {
        type: 'dynamic',
        mass: 3,
        inertia: [1, 1, 1],
        position: [1, 0, 0],
      });
      const j = addJoint(w, {
        type: 'fixed',
        bodyA: ground,
        bodyB: pend,
        anchorA: [0, 0, 0],
        anchorB: [0, 0, 0],
        forceThreshold: 20,
        torqueThreshold: 20,
      });
      // Add an extra dynamic collider pair so parallel stepper dispatches work.
      const s1 = addBody(w, { type: 'static', position: [10, 0, 0] });
      const s2 = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: [10, 0.9, 0],
        linearVelocity: [0, -1, 0],
      });
      addCollider(w, s1, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
      addCollider(w, s2, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
      return { w, j, ground, pend };
    };

    const ts = build();
    const wasm = build();
    const par = build();
    const reports = build();
    const nonOrderedSubsteps = build();

    step(ts.w, 1 / 60);
    createWasmStepper()(wasm.w, 1 / 60);
    const advancePar = createParallelStepper([makeWorker(), makeWorker()], { minPairs: 1 });
    await advancePar(par.w, 1 / 60);
    const rep = stepWithReports(reports.w, 1 / 60);
    step(nonOrderedSubsteps.w, 1 / 60, box3DContactHooks(nonOrderedSubsteps.w, { substeps: 4 }));

    const tsEvents = jointThresholdsOf(drainEvents(ts.w));
    const wasmEvents = jointThresholdsOf(drainEvents(wasm.w));
    const parEvents = jointThresholdsOf(drainEvents(par.w));
    const repEvents = jointThresholdsOf(rep.events);
    const subEvents = jointThresholdsOf(drainEvents(nonOrderedSubsteps.w));

    expect(tsEvents).toHaveLength(1);
    expect(tsEvents[0]!.joint).toBe(ts.j);
    expect(tsEvents[0]!.bodyA).toBe(ts.ground);
    expect(tsEvents[0]!.bodyB).toBe(ts.pend);
    expect(tsEvents[0]!.force).toBeGreaterThanOrEqual(20);
    expect(tsEvents[0]!.torque).toBeGreaterThanOrEqual(20);
    expect(tsEvents[0]!.substep).toBeUndefined();
    expect(wasmEvents).toEqual(tsEvents);
    expect(parEvents).toEqual(tsEvents);
    expect(repEvents).toEqual(tsEvents);

    expect(subEvents).toHaveLength(1);
    expect(subEvents[0]!.joint).toBe(nonOrderedSubsteps.j);
    expect(subEvents[0]!.substep).toBeGreaterThanOrEqual(1);
    expect(subEvents[0]!.substep).toBeLessThanOrEqual(4);
    expect(subEvents[0]!.force >= 20 || subEvents[0]!.torque >= 20).toBe(true);
  });

  it('supports explicit spring, passive filter (inclusive 0), hinge torque, and breaking joints', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
    const a = addBody(w, { type: 'static', position: [0, 0, 0] });
    const bSpring = addBody(w, { type: 'dynamic', mass: 1, position: [2, 0, 0] });
    const bFilter = addBody(w, { type: 'dynamic', mass: 1, position: [0, 2, 0] });
    const bHinge = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [0, 0, 2],
      angularVelocity: [0, 5, 0],
    });
    const bBreak = addBody(w, {
      type: 'dynamic',
      mass: 2,
      position: [0, -2, 0],
      linearVelocity: [0, -50, 0],
    });

    const jSpring = addJoint(w, {
      type: 'spring',
      bodyA: a,
      bodyB: bSpring,
      anchorA: [0, 0, 0],
      anchorB: [2, 0, 0],
      restLength: 1,
      stiffness: 50,
      damping: 0,
      forceThreshold: 50,
    });
    const jFilter = addJoint(w, {
      type: 'filter',
      bodyA: a,
      bodyB: bFilter,
      anchorA: [0, 0, 0],
      forceThreshold: 0,
    });
    const jHinge = addJoint(w, {
      type: 'hinge',
      bodyA: a,
      bodyB: bHinge,
      anchorA: [0, 0, 2],
      axis: [0, 0, 1],
      torqueThreshold: 10,
    });
    const jBreak = addJoint(w, {
      type: 'fixed',
      bodyA: a,
      bodyB: bBreak,
      anchorA: [0, -2, 0],
      breakForce: 100,
      forceThreshold: 50,
    });

    step(w, 1 / 60);
    const events = jointThresholdsOf(drainEvents(w));
    expect(events.map((e) => e.joint)).toEqual([jSpring, jFilter, jHinge, jBreak]);
    expect(events[0]!.force).toBeCloseTo(50, 9);
    expect(events[0]!.torque).toBe(0);
    expect(events[1]!.force).toBe(0);
    expect(events[1]!.torque).toBe(0);
    expect(events[2]!.torque).toBeGreaterThanOrEqual(10);
    expect(events[3]!.force).toBeGreaterThanOrEqual(100);
    // The breaking joint was removed AFTER recording its threshold event.
    expect(getJoint(w, jBreak)).toBeUndefined();
  });

  it('deduplicates island-substep jointThreshold events to the earliest 1-based substep in ascending handle order', () => {
    const w = createWorld({ dims: 2, gravity: [0, -10], solver: { sleeping: false } });
    const a1 = addBody(w, { type: 'static', position: [0, 0] });
    const b1 = addBody(w, { type: 'dynamic', mass: 2, position: [1, 0] });
    setBodySolverOptions(w, b1, { additionalSolverIterations: 3 });
    const j1 = addJoint(w, {
      type: 'fixed',
      bodyA: a1,
      bodyB: b1,
      anchorA: [0, 0],
      anchorB: [1, 0],
      forceThreshold: 10,
    });
    const a2 = addBody(w, { type: 'static', position: [10, 0] });
    const b2 = addBody(w, { type: 'dynamic', mass: 2, position: [11, 0] });
    const j2 = addJoint(w, {
      type: 'fixed',
      bodyA: a2,
      bodyB: b2,
      anchorA: [10, 0],
      anchorB: [11, 0],
      forceThreshold: 10,
    });
    step(w, 1 / 60);
    const events = jointThresholdsOf(drainEvents(w));
    expect(events).toHaveLength(2);
    expect(events.map((e) => e.joint)).toEqual([j1, j2]);
    expect(events[0]!.substep).toBe(1);
    expect(events[1]!.substep).toBe(1);
  });

  it('emits jointThreshold for a spring that breaks in the first substep of a multi-substep Box frame', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
    const a = addBody(w, { type: 'static', position: [0, 0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 1, position: [2, 0, 0] });
    const j = addJoint(w, {
      type: 'spring',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      anchorB: [2, 0, 0],
      restLength: 1,
      stiffness: 50,
      forceThreshold: 10,
      breakForce: 20,
    });
    step(w, 1 / 60, box3DContactHooks(w, { substeps: 4 }));
    expect(getJoint(w, j)).toBeUndefined();
    const events = jointThresholdsOf(drainEvents(w));
    expect(events).toHaveLength(1);
    expect(events[0]!.joint).toBe(j);
    expect(events[0]!.force).toBeCloseTo(50, 9);
    expect(events[0]!.substep).toBe(1);
  });

  it('rejects stored constraintHertz on joints configured in nscContact.joints', () => {
    const w = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
    const a = addBody(w, { type: 'static', position: [0, 0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 1, position: [1, 0, 0] });
    const j = addJoint(w, {
      type: 'hinge',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [0, 0, 1],
      constraintHertz: 2,
      constraintDampingRatio: 1,
    });
    expect(() =>
      step(w, 1 / 60, { nscContact: { joints: new Map([[j, { model: 'lock' }]]) } })
    ).toThrow(/incompatible nscContact joint/);
  });

  it('suppresses events for disabled joints/bodies and sleepers, without waking on threshold edits', () => {
    const w = createWorld({ dims: 2, gravity: [0, -10], solver: { sleeping: true } });
    const a = addBody(w, { type: 'static', position: [0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 1, position: [1, 0] });
    const j = addJoint(w, {
      type: 'fixed',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [1, 0],
    });
    sleepBody(w, b);
    expect(isSleeping(w, b)).toBe(true);

    // Threshold edits must NOT wake sleeping bodies.
    setJointForceThreshold(w, j, 0);
    setJointTorqueThreshold(w, j, 0);
    setJointEventThresholds(w, j, { forceThreshold: 0, torqueThreshold: 0 });
    expect(isSleeping(w, b)).toBe(true);
    step(w, 1 / 60);
    expect(jointThresholdsOf(drainEvents(w))).toEqual([]);

    // Constraint tuning edit DOES wake sleeping bodies.
    setJointConstraintTuning(w, j, { hertz: 10, dampingRatio: 1 });
    expect(isSleeping(w, b)).toBe(false);
    step(w, 1 / 60);
    expect(jointThresholdsOf(drainEvents(w))).toHaveLength(1);

    // Disabled joint emits nothing.
    setJointEnabled(w, j, false);
    step(w, 1 / 60);
    expect(jointThresholdsOf(drainEvents(w))).toEqual([]);
    setJointEnabled(w, j, true);

    // Disabled body emits nothing.
    setBodyEnabled(w, b, false);
    step(w, 1 / 60);
    expect(jointThresholdsOf(drainEvents(w))).toEqual([]);
    setBodyEnabled(w, b, true);

    // Clearing thresholds stops events.
    setJointForceThreshold(w, j, undefined);
    setJointTorqueThreshold(w, j, undefined);
    step(w, 1 / 60);
    expect(jointThresholdsOf(drainEvents(w))).toEqual([]);
  });

  it('round-trips thresholds and constraint tuning via snapshot/restore and scenario serialization', () => {
    const scenario: Scenario = {
      version: 1,
      world: {
        dims: 3,
        gravity: [0, -9.81, 0],
        solver: { sleeping: false },
      },
      assets: [
        {
          id: 'box',
          body: { type: 'dynamic', mass: 2 },
          colliders: [{ shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 }],
        },
        {
          id: 'anchor',
          body: { type: 'static' },
        },
      ],
      instances: [
        { id: 'a', asset: 'anchor', position: [0, 0, 0] },
        { id: 'b', asset: 'box', position: [1, 0, 0] },
      ],
      joints: [
        {
          id: 'weld',
          type: 'fixed',
          bodyA: 'a',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [1, 0, 0],
          forceThreshold: 5,
          torqueThreshold: 5,
          constraintHertz: 6,
          constraintDampingRatio: 0.75,
        },
      ],
    };

    const loaded = loadScenario(serializeScenario(scenario, 'json'), 'json');
    const j = loaded.joints.get('weld')!;
    const rec = getJoint(loaded.world, j)!;
    expect(rec.forceThreshold).toBe(5);
    expect(rec.torqueThreshold).toBe(5);
    expect(rec.constraintHertz).toBe(6);
    expect(rec.constraintDampingRatio).toBe(0.75);

    const saved = snapshot(loaded.world);
    step(loaded.world, 1 / 60);
    const first = jointThresholdsOf(drainEvents(loaded.world));
    expect(first).toHaveLength(1);
    const afterFirst = checksum(loaded.world);

    restore(loaded.world, saved);
    const restored = getJoint(loaded.world, j)!;
    expect(restored.forceThreshold).toBe(5);
    expect(restored.torqueThreshold).toBe(5);
    expect(restored.constraintHertz).toBe(6);
    expect(restored.constraintDampingRatio).toBe(0.75);

    step(loaded.world, 1 / 60);
    expect(jointThresholdsOf(drainEvents(loaded.world))).toEqual(first);
    expect(checksum(loaded.world)).toBe(afterFirst);
  });

  it('rejects invalid inputs atomically without mutating world state', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { sleeping: false } });
    const a = addBody(w, { type: 'static', position: [0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 1, position: [1, 0] });
    const j = addJoint(w, {
      type: 'fixed',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [1, 0],
      forceThreshold: 12,
      constraintHertz: 8,
      constraintDampingRatio: 1,
    });
    const before = checksum(w);
    const beforeJoint = structuredClone(getJoint(w, j));

    expect(() =>
      addJoint(w, {
        type: 'fixed',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0],
        constraintDampingRatio: 1,
      })
    ).toThrow(TypeError);
    expect(() =>
      addJoint(w, {
        type: 'fixed',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0],
        forceThreshold: -1,
      })
    ).toThrow(RangeError);
    expect(() => setJointForceThreshold(w, j, Number.NaN)).toThrow(RangeError);
    expect(() => setJointTorqueThreshold(w, j, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => setJointEventThresholds(w, j, { forceThreshold: 1, bogus: 2 } as never)).toThrow();
    expect(() => setJointConstraintTuning(w, j, { hertz: -1 })).toThrow(RangeError);
    expect(() => setJointConstraintTuning(w, j, { hertz: 5, dampingRatio: -0.1 })).toThrow(
      RangeError
    );
    expect(() => setJointConstraintTuning(w, j, {} as never)).toThrow(TypeError);
    expect(() => setJointConstraintTuning(w, j, { hertz: 5, unknown: 1 } as never)).toThrow();

    expect(checksum(w)).toBe(before);
    expect(getJoint(w, j)).toEqual(beforeJoint);

    removeJoint(w, j);
    expect(() => setJointForceThreshold(w, j, 5)).toThrow();
    expect(() => setJointConstraintTuning(w, j, { hertz: 5 })).toThrow();
  });
});
