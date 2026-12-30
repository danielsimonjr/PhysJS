import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addJoint,
  applyForce,
  applyTorque,
  box2DContactHooks,
  box2DJointEvents,
  checksum,
  createWasmStepper,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  restore,
  setColliderEventThresholds,
  setKinematicTarget,
  snapshot,
  step,
} from '../src/index';
import { make, scenes } from './fixtures/box2d-scenes';

const native = readFileSync(new URL('./fixtures/box2d-substeps.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' ').map(Number));
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

for (const [id, [kind]] of scenes.entries()) {
  it(
    'matches four-substep Box2D 3.2.0 ' + kind + ' loads and first event passes in scene ' + id,
    () => {
      const rows = native.filter((row) => row[0] === id);
      expect(rows).toHaveLength(10);
      let digest: string | undefined;
      for (const [run, advance] of steppers.entries()) {
        const { w, b, joint, second, thresholds } = make(id);
        const hooks = box2DContactHooks(w, { substeps: 4 });
        for (const row of rows) {
          if (run && row[1] === 6) {
            const events = box2DJointEvents(w, thresholds);
            restore(w, snapshot(w));
            expect(box2DJointEvents(w, thresholds)).toEqual(events);
          }
          advance(w, 0.01, hooks);
          expect(w.steps).toBe(row[1]!);
          expect(w.time).toBeCloseTo(row[1]! * 0.01, 12);
          const colors = [...w.solver.box2D!.colors.values()].reduce((s, n) => s | (1 << n), 0);
          expect(colors).toBe(row[2]!);
          const fired = box2DJointEvents(w, thresholds);
          const bits = fired.reduce((s, e) => s | (e.joint === joint ? 1 : 2), 0);
          expect(bits).toBe(row[3]!);
          expect(fired).toHaveLength((bits & 1) + (bits >> 1));
          for (const e of fired) {
            expect(e.step).toBe(row[1]!);
            expect(e.substep).toBe(row[e.joint === joint ? 4 : 5]!);
          }

          const report = getJointReaction(w, joint);
          const alignedStop = id === 16;
          const tolerance = id < 16 ? 0.001 : 0.016;
          for (const [k, v] of report.force.entries())
            expect(Math.abs(v - row[6 + k]!)).toBeLessThan(tolerance);
          expect(Math.abs(report.torque[0]! - row[8]!)).toBeLessThan(0.00021);
          if (second)
            expect(Math.abs(getJointReaction(w, second).force[0]! - row[24]!)).toBeLessThan(
              tolerance
            );
          for (const [j, handle] of b.slice(1).entries()) {
            const pos = getPosition(w, handle),
              vel = getLinearVelocity(w, handle);
            const first = 9 + 5 * j;
            for (let k = 0; k < 2; k++) {
              expect(Math.abs(pos[k]! - row[first + k]!)).toBeLessThan(
                alignedStop ? 0.000021 : 0.000002
              );
              expect(Math.abs(vel[k]! - row[first + k + 2]!)).toBeLessThan(
                alignedStop ? 0.004 : 0.00015
              );
            }
            expect(Math.abs(getAngularVelocity(w, handle).at(-1)! - row[first + 4]!)).toBeLessThan(
              0.00035
            );
          }
        }
        digest ??= checksum(w);
        expect(checksum(w)).toBe(digest);
      }
    },
    60000
  );
}

it('discovers and reports one pair per interval, accumulating all its impulses', () => {
  const { w, joint, thresholds } = make(23);
  for (const collider of w.colliders.byHandle.keys())
    setColliderEventThresholds(w, collider, { hitSpeedThreshold: 0, contactForceThreshold: 0 });
  const offsets: number[] = [];
  let filtered = 0,
    prepared = 0,
    reports = 0,
    impulse = 0;
  step(w, 0.01, {
    ...box2DContactHooks(w, { substeps: 4 }),
    filter() {
      filtered++;
      return true;
    },
    preSolve() {
      prepared++;
      return {};
    },
    postSolve(p) {
      expect(w.steps).toBe(1);
      expect(p.substep!.dt).toBe(0.0025);
      offsets.push(p.substep!.offset);
      impulse += p.normalImpulse;
    },
    profile(p) {
      reports++;
      expect(p.manifolds).toBe(1);
      expect(p.solvedPoints).toBe(4);
    },
  });
  expect([filtered, prepared, reports]).toEqual([1, 1, 1]);
  expect(offsets).toEqual([0, 0.0025, 0.005, 0.0075]);
  const events = drainEvents(w);
  const hits = events.filter((e) => e.type === 'hit');
  const forces = events.filter((e) => e.type === 'contactForce');
  expect(hits).toHaveLength(1);
  expect(forces).toHaveLength(1);
  expect(hits[0]!.normalImpulse).toBeCloseTo(impulse, 12);
  expect(forces[0]!.totalForceMagnitude).toBeCloseTo(impulse / 0.01, 12);
  expect(box2DJointEvents(w, thresholds)[0]!.substep).toBe(4);
  expect(box2DJointEvents(w, new Map([[joint, { forceThreshold: 0 }]]))[0]!.substep).toBe(1);
  expect(box2DJointEvents(w, new Map())).toEqual([]);
});

it('holds force and torque through the entire interval and interpolates kinematic targets', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(w, { type: 'dynamic', mass: 2, inertia: [4] });
  const platform = addBody(w, { type: 'kinematic-position' });
  setKinematicTarget(w, platform, [2, -1]);
  applyForce(w, body, [6, -4]);
  applyTorque(w, body, [8]);
  const hooks = box2DContactHooks(w, { substeps: 4 });
  step(w, 0.1, hooks);
  expect(getPosition(w, platform)).toEqual([2, -1]);
  expect(getPosition(w, body)[0]!).toBeCloseTo(0.01875, 12);
  for (let i = 0; i < 2; i++) {
    expect(getLinearVelocity(w, body)[0]!).toBeCloseTo(0.3, 12);
    expect(getLinearVelocity(w, body)[1]!).toBeCloseTo(-0.2, 12);
    expect(getAngularVelocity(w, body)[0]!).toBeCloseTo(0.2, 12);
    if (!i) step(w, 0.1, hooks);
  }
});

it('validates the common substep count and preserves the previous single-step output', () => {
  const { w } = make(1);
  for (const substeps of [0, -1, 1.5, NaN, Infinity])
    expect(() => box2DContactHooks(w, { substeps })).toThrow();
  const saved = checksum(w);
  expect(() => step(w, Number.MIN_VALUE, box2DContactHooks(w, { substeps: 2 }))).toThrow();
  expect(checksum(w)).toEqual(saved);
  const other = structuredClone(w);
  step(w, 0.01, box2DContactHooks(w, { substeps: 1 }));
  step(other, 0.01, box2DContactHooks(other));
  expect(checksum(w)).toEqual(checksum(other));
  expect(box2DJointEvents(w)[0]!.substep).toBeUndefined();
});

it('keeps axial springs in their own reaction channel for ordered rails and hinges', () => {
  for (const rotary of [false, true]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const bodyA = addBody(w, { type: 'static' });
    const bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    const joint = addJoint(w, {
      bodyA,
      bodyB,
      anchorA: [0, 0],
      hertz: 5,
      dampingRatio: 1,
      ...(rotary
        ? { type: 'revolute', targetAngle: 0.1 }
        : { type: 'prismatic', axis: [1, 0], targetTranslation: 0.1 }),
    });
    const ordinary = structuredClone(w);
    const channel = rotary ? 'torque' : 'force';
    step(w, 0.01, box2DContactHooks(w, { substeps: 4 }));
    expect(getJointReaction(w, joint, 'spring')[channel][0]!).toBeGreaterThan(1);
    expect(getJointReaction(w, joint)[channel][0]!).toBe(0);
    expect(box2DJointEvents(w)[0]![channel]).toBe(0);
    step(ordinary, 0.01);
    expect(getJointReaction(ordinary, joint)[channel][0]!).toBeGreaterThan(1);
  }
});

it('keeps distinct first crossings when joint handle order differs from firing order', () => {
  const { w, joint, second, thresholds } = make(25);
  step(w, 0.01, box2DContactHooks(w, { substeps: 4 }));
  const reports = box2DJointEvents(w, thresholds);
  expect(reports.map((e) => [e.joint, e.substep])).toEqual([
    [joint, 3],
    [second!, 1],
  ]);
  restore(w, snapshot(w));
  expect(box2DJointEvents(w, thresholds)).toEqual(reports);
  step(w, 0.01);
  expect(box2DJointEvents(w, thresholds)).toEqual([]);
});
