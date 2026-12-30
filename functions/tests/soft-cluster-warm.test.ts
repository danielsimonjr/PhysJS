import { expect, it } from 'bun:test';
import {
  createWorld,
  addSoftBody,
  addBody,
  addSoftCluster,
  addSoftClusterJoint,
  setSoftClusterPinned,
  stepSoftBodies,
  createWasmSoftStepper,
  getSoftClusterJointState,
  restoreSoftClusterJointState,
  getLinearVelocity,
  setPosition,
  setLinearVelocity,
  setRotation,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
} from '../src/index';

const simd = createWasmSoftStepper({ simd: 'required' });
const scalar = createWasmSoftStepper({ simd: 'off' });
const dt = 0.01;
for (const dims of [2, 3] as const) {
  const v = (x = 0, y = 0, z = 0) => [x, y, z].slice(0, dims);
  const rig = (warmStart: boolean, global = true) => {
    const w = createWorld({ dims, gravity: v(0, -10), solver: { warmStart: global } });
    const s = addSoftBody(w, { positions: [v(), v()], pinned: [0] });
    const support = addSoftCluster(s, [0]);
    const hanging = addSoftCluster(s, [1]);
    const h = addBody(w, { type: 'dynamic', mass: 1 });
    const a = addSoftClusterJoint(support, hanging, {
      type: 'spherical',
      warmStart,
      correction: 0,
    });
    const b = addSoftClusterJoint(hanging, h, { type: 'spherical', warmStart, correction: 0 });
    const advance = (iterations = 1, h = dt, step = stepSoftBodies) =>
      step(w, [s], h, { clusterJoints: [a, b], iterations }).clusterJoints!;
    const speed = () => getLinearVelocity(w, h)[1]!;
    return { advance, speed, a, b, h, w, s, hanging };
  };
  it(`warm-starts coupled ${dims}D supports from accumulated impulses before a one-sweep solve`, () => {
    const hot = rig(true),
      cold = rig(false),
      off = rig(true, false);
    // Two equal free masses under gravity. Each sweep resets the top
    // velocity to zero then shares the lower particle's velocity equally.
    const expected = [-0.05, -0.05, -0.025, 0, 0.0125, 0.0125, 0.00625, 0];
    for (const [i, goal] of expected.entries()) {
      const [one, two] = hot.advance(1, dt, [scalar, simd, stepSoftBodies][i % 3]);
      expect(one!.warmStarted).toBe(i > 0);
      expect(two!.warmStarted).toBe(i > 0);
      expect(hot.speed()).toBeCloseTo(goal, 12);
      // The physical reaction includes the seed and every correction once.
      const load = goal - (expected[i - 1] ?? 0) + 0.1;
      expect(one!.b.impulse[1]).toBeCloseTo(2 * load, 11);
      expect(two!.b.impulse[1]).toBeCloseTo(load, 11);
      expect(one!.a.particleImpulses![0]![1]).toBeCloseTo(-2 * load, 11);
      expect(cold.advance()[0]).not.toHaveProperty('warmStarted');
      expect(off.advance()[0]!.warmStarted).toBe(false);
      expect(cold.speed()).toBeCloseTo(-0.1 * (1 - 0.5 ** (i + 1)), 12);
      expect(off.speed()).toBe(cold.speed());
      expect(getSoftClusterJointState(off.a)).toEqual({});
    }
  });
  it(`rescales ${dims}D reactions for a new timestep and skips stale or rank-deficient blocks`, () => {
    const { w, s, a, b, advance, speed, hanging } = rig(true);
    advance(55);
    expect(speed()).toBeCloseTo(0, 12);
    const [one, two] = advance(1, dt / 2, scalar);
    expect(speed()).toBeCloseTo(0, 12);
    expect(one!.b.impulse[1]).toBeCloseTo(0.1, 12);
    expect(two!.b.impulse[1]).toBeCloseTo(0.05, 12);
    setSoftClusterPinned(hanging, true);
    const [locked] = advance();
    expect(locked!.warmStarted).toBe(false);
    expect(locked!.b.impulse).toEqual(v());
    expect(getSoftClusterJointState(b).cache!.step).toBe(w.steps);
    stepSoftBodies(w, [s], dt);
    expect(getSoftClusterJointState(a)).toEqual({});
    expect(getSoftClusterJointState(b)).toEqual({});
    expect(advance()[1]!.warmStarted).toBe(false);
  });
  it(`drops a slack ${dims}D rope's cached tension without a phantom pull`, () => {
    const w = createWorld({ dims, gravity: v() });
    const s = addSoftBody(w, { positions: [v()], pinned: [0] });
    const h = addBody(w, { type: 'dynamic', mass: 1, position: v(0, 1), linearVelocity: v(0, 2) });
    const j = addSoftClusterJoint(addSoftCluster(s, [0]), h, {
      type: 'rope',
      maxLength: 1,
      warmStart: true,
    });
    const next = () =>
      stepSoftBodies(w, [s], dt, { clusterJoints: [j], iterations: 1 }).clusterJoints![0]!;
    expect(next().b.impulse[1]).toBeCloseTo(-2, 12);
    setPosition(w, h, v(0, 0.5));
    const slack = next();
    expect(slack.warmStarted).toBe(false);
    expect(slack.b.impulse[1]).toBe(0);
    expect(getLinearVelocity(w, h)[1]).toBe(0);
  });
  it(`projects a ${dims}D slider wrench into a rotated basis and drops cache on drive edits`, () => {
    const w = createWorld({ dims, gravity: v() });
    const s = addSoftBody(w, { positions: [v(-1), v(1), v(0, -1), v(0, 1)], pinned: [0, 1, 2, 3] });
    const h = addBody(w, {
      type: 'dynamic',
      mass: 1,
      linearVelocity: v(0, 2),
      inertia: dims === 2 ? [1] : [1, 1, 1],
    });
    const j = addSoftClusterJoint(addSoftCluster(s, [0, 1, 2, 3]), h, {
      type: 'prismatic',
      axis: v(1),
      warmStart: true,
      motor: { speed: 5, maxEffort: 10 },
    });
    const next = () => simd(w, [s], dt, { clusterJoints: [j], iterations: 1 }).clusterJoints![0]!;
    next();
    const old = getSoftClusterJointState(j);
    expect(old.cache!.linear[1]).toBeCloseTo(-2, 10);
    expect(old.cache!.axis).toBeCloseTo(0.1, 10);
    restoreSoftClusterJointState(j, old);
    (old.cache!.linear as number[])[1] = 99;
    expect(getSoftClusterJointState(j).cache!.linear[1]).toBeCloseTo(-2, 10);
    for (const [i, point] of [v(0, -1), v(0, 1), v(1), v(-1)].entries())
      setPosition(w, s.particles[i]!, point);
    setRotation(w, h, dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
    setPosition(w, h, v());
    setLinearVelocity(w, h, v());
    const report = next();
    expect(report.warmStarted).toBe(true);
    expect(report.axis!.initialSpeed).toBeCloseTo(0, 11);
    expect(report.b.impulse[0]).toBeCloseTo(0, 11);
    expect(report.b.impulse[1]).toBeCloseTo(0.1, 11);
    setSoftClusterJointMotor(j, { speed: -2, maxEffort: 5 });
    expect(getSoftClusterJointState(j)).toEqual({});
    expect(next().warmStarted).toBe(false);
    setPosition(w, h, v());
    setLinearVelocity(w, h, v());
    setSoftClusterJointLimits(j, [0, 0]);
    expect(getSoftClusterJointState(j)).toEqual({});
    const stalled = next().axis!;
    expect(stalled.motorEffort).toBeCloseTo(-5, 10);
    expect(stalled.limitEffort).toBeCloseTo(5, 10);
  });
  it(`matches the implicit ${dims}D offset spring while carrying a changing radial direction`, () => {
    function system(warmStart: boolean) {
      const w = createWorld({ dims, gravity: v() });
      const s = addSoftBody(w, { positions: [v()], pinned: [0] });
      const h = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: v(-1, 2),
        inertia: dims === 2 ? [1] : [1, 1, 1],
      });
      const j = addSoftClusterJoint(addSoftCluster(s, [0]), h, {
        type: 'spring',
        anchorB: v(1, 0),
        restLength: 1,
        stiffness: 100,
        damping: 10,
        warmStart,
      });
      return () =>
        stepSoftBodies(w, [s], dt, { clusterJoints: [j], iterations: 1 }).clusterJoints![0]!;
    }
    const hot = system(true),
      cold = system(false);
    for (let i = 0; i < 12; i++) {
      const accelerated = hot(),
        baseline = cold();
      expect(accelerated.warmStarted).toBe(i > 0);
      if (!i) {
        // The payload contributes 1/m + r²/I = 2 kg⁻¹.
        const impulse = (-dt * 100) / (1 + 2 * dt * (10 + dt * 100));
        expect(accelerated.b.impulse[1]).toBeCloseTo(impulse, 12);
        expect(accelerated.b.angularImpulse.at(-1)).toBeCloseTo(impulse, 12);
      }
      expect(accelerated.distance).toBeCloseTo(baseline.distance, 12);
      for (const [k, x] of accelerated.b.impulse.entries())
        expect(x).toBeCloseTo(baseline.b.impulse[k]!, 12);
      expect(accelerated.b.angularImpulse.at(-1)).toBeCloseTo(
        baseline.b.angularImpulse.at(-1)!,
        12
      );
    }
  });
}
