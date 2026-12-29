import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addJoint,
  checksum,
  createWasmStepper,
  createWorld,
  getJointCoordinate,
  getRotation,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setJointLimits,
  setKinematicTarget,
  setJointMotor,
  setJointServo,
  setJointSpring,
  setRotation,
  snapshotScenario,
  step,
  type JointDescriptor,
} from '../src/index';

// Unwrapped rotor angle every 60 steps. Rapier JS 0.21.0, 1 PGS step at 120 Hz.
const measurements = {
  2: [
    4.740113321934835, 9.480227597543987, 14.22034157116154, 9.107752863560812, 3.995161835347311,
    -1.1174285411834721, -6.230019383375542, -11.342610247919353,
  ],
  3: [
    4.747521451023932, 9.495043733374665, 14.242566066832964, 9.120679937172804, 3.99879167623788,
    -1.1230965540079465, -6.2449851569365515, -11.36687344898306,
  ],
};

function rotor(dims: 2 | 3) {
  const w = createWorld({ dims, gravity: new Array(dims).fill(0), solver: { sleeping: false } });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, { type: 'dynamic', mass: 2, inertia: dims === 2 ? [1] : [1, 1, 1] });
  const base: JointDescriptor = {
    bodyA,
    bodyB,
    ...(dims === 2
      ? { type: 'revolute' as const, anchorA: [0, 0] }
      : { type: 'hinge' as const, anchorA: [0, 0, 0], axis: [0, 0, 1] }),
  };
  return { w, base };
}

for (const dims of [2, 3] as const) {
  it(`tracks multiple turns and reversals in ${dims}D against Rapier`, () => {
    const { w, base } = rotor(dims);
    const j = addJoint(w, {
      ...base,
      continuousAngle: true,
      motorSpeed: 9.5,
      maxMotorTorque: 5000,
    });
    for (let i = 1; i <= 480; i++) {
      if (i === 181) setJointMotor(w, j, -10.25, 5000);
      step(w, 1 / 120);
      if (i % 60 === 0) {
        const state = getJointCoordinate(w, j);
        const expected = (9.5 * Math.min(i, 180) - 10.25 * Math.max(i - 180, 0)) / 120;
        expect(state.position).toBeCloseTo(expected, 9);
        expect(state.speed).toBeCloseTo(i <= 180 ? 9.5 : -10.25, 8);
        expect(Math.abs(state.position - measurements[dims][i / 60 - 1]!)).toBeLessThan(
          dims === 2 ? 0.033 : 0.009
        );
      }
    }
  });
  it(`keeps stops and spring targets on the same branch after retuning in ${dims}D`, () => {
    const { w, base } = rotor(dims);
    const j = addJoint(w, {
      ...base,
      continuousAngle: true,
      hertz: 2,
      dampingRatio: 1,
      targetAngle: 7,
    });
    const run = () => {
      for (let i = 0; i < 360; i++) step(w, 1 / 120);
      return getJointCoordinate(w, j).position;
    };
    expect(run()).toBeCloseTo(7, 6);
    setJointSpring(w, j, { hertz: 2, dampingRatio: 1, targetAngle: -10 });
    setJointLimits(w, j, [-8, 10]);
    expect(run()).toBeCloseTo(-8, 6);
    setJointSpring(w, j);
    setJointServo(w, j, 14, 225, 30, 150);
    expect(run()).toBeCloseTo(10, 6);
    setJointLimits(w, j);
    expect(run()).toBeCloseTo(14, 6);
    if (dims === 3) {
      const q = getRotation(w, base.bodyB);
      setRotation(
        w,
        base.bodyB,
        q.map((v) => -v)
      );
      expect(getJointCoordinate(w, j).position).toBeCloseTo(14, 6);
    }
  });
  it(`keeps default ${dims}D limits and targets in the principal interval`, () => {
    const { w, base } = rotor(dims);
    expect(() => addJoint(w, { ...base, continuousAngle: 1 as unknown as boolean })).toThrow();
    expect(() => addJoint(w, { ...base, limits: [-4, 4] })).toThrow();
    const j = addJoint(w, { ...base, motorSpeed: 8, maxMotorTorque: 5000 });
    expect(() => setJointLimits(w, j, [-4, 4])).toThrow();
    expect(() => setJointServo(w, j, 8, 100, 20, 40)).toThrow();
    expect(() => setJointSpring(w, j, { hertz: 1, targetAngle: 8 })).toThrow();
    for (let i = 0; i < 60; i++) step(w, 1 / 120);
    expect(getJointCoordinate(w, j).position).toBeCloseTo(4 - 2 * Math.PI, 2);
  });
}
it('retains the turn count in YAML, JSON and checkpoints across both steppers', () => {
  const source = readFileSync(new URL('../../examples/winch.yaml', import.meta.url), 'utf8');
  const a = loadScenario(serializeScenario(loadScenario(source, 'yaml').scenario));
  const j = a.joints.get('winch')!;
  for (let i = 0; i < 120; i++) step(a.world, 1 / 120);
  const before = checksum(a.world);
  expect(getJointCoordinate(a.world, j).position).toBeGreaterThan(2 * Math.PI);
  expect(checksum(a.world)).toBe(before);
  const b = restoreScenario(snapshotScenario(a));
  const wasm = createWasmStepper({ simd: 'required' });
  for (let i = 0; i < 240; i++) {
    step(a.world, 1 / 120);
    wasm(b.world, 1 / 120);
  }
  expect(getJointCoordinate(b.world, j).position).toBeCloseTo(4 * Math.PI, 7);
  expect(checksum(a.world)).toBe(checksum(b.world));
});

it('counts passive relative turns at accepted kinematic targets on a skew axis', () => {
  const w = createWorld({ dims: 3 });
  const axis = [0.6, 0.8, 0];
  const q = (theta: number) => [Math.cos(theta / 2), ...axis.map((x) => x * Math.sin(theta / 2))];
  const a = addBody(w, { type: 'kinematic-position', rotation: q(0.6) });
  const b = addBody(w, { type: 'kinematic-position', rotation: q(-1) });
  const j = addJoint(w, {
    type: 'hinge',
    bodyA: a,
    bodyB: b,
    axis,
    anchorA: [0, 0, 0],
    continuousAngle: true,
  });
  for (let i = 1; i <= 80; i++) {
    setKinematicTarget(w, a, [0, 0, 0], q(0.6 + 0.2 * i));
    setKinematicTarget(w, b, [0, 0, 0], q(-1 - 0.3 * i));
    step(w, 1 / 120);
    expect(getJointCoordinate(w, j).position).toBeCloseTo(-0.5 * i, 10);
  }
});
