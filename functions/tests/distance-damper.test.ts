import { expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  checksum,
  createWasmStepper,
  createWorld,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setJointServo,
  snapshotScenario,
  step,
} from '../src/index';

const damper = {
  type: 'distance',
  anchorA: [0, 0],
  anchorB: [3, 4],
  motorTarget: 5,
  motorStiffness: 0,
  motorDamping: 20,
  maxMotorForce: 500,
} as const;
it('integrates a pure two-point damper without a restoring force across portable forms and steppers', () => {
  const scenario = {
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      { id: 'support', body: { type: 'static' } },
      { id: 'mass', body: { type: 'dynamic', mass: 2, inertia: [2] } },
    ],
    instances: [
      { id: 'pin', asset: 'support' },
      { id: 'bob', asset: 'mass', position: [3, 4], linearVelocity: [3, 4] },
    ],
    joints: [{ ...damper, id: 'dashpot', bodyA: 'pin', bodyB: 'bob' }],
  };
  const a = loadScenario(JSON.stringify(scenario), 'json');
  let b = loadScenario(serializeScenario(a.scenario, 'yaml'), 'yaml');
  const wasm = createWasmStepper();
  const j = a.joints.get('dashpot')!;
  const dt = 0.01;
  for (let i = 1; i <= 8; i++) {
    step(a.world, dt);
    wasm(b.world, dt);
    const speed = 5 / (1 + (20 * dt) / 2) ** i;
    expect(getJointCoordinate(a.world, j).speed).toBeCloseTo(speed, 11);
    expect(getJointReaction(a.world, j, 'motor').force[1]).toBeCloseTo(-0.8 * 20 * speed, 10);
    if (i === 4) b = restoreScenario(snapshotScenario(b));
  }
  expect(snapshotScenario(b)).toEqual(snapshotScenario(a));
  setJointServo(a.world, j, 0, 0, 40, 10);
  step(a.world, dt);
  expect(getJointReaction(a.world, j, 'motor').force[0]).toBeCloseTo(-6, 11);
});

it('rejects ineffective or invalid zero-stiffness drives and leaves live joints intact', () => {
  const w = createWorld({ dims: 2 });
  const bodyA = addBody(w, { type: 'static' }),
    bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1], position: [3, 4] });
  const joint = { ...damper, bodyA, bodyB };
  const { motorDamping: _, ...none } = joint;
  expect(() => addJoint(w, none)).toThrow();
  for (const motorDamping of [0, -1, Infinity, NaN])
    expect(() => addJoint(w, { ...joint, motorDamping })).toThrow();
  expect(() => addJoint(w, { ...joint, motorStiffness: -1 })).toThrow();
  const h = addJoint(w, { type: 'revolute', bodyA, bodyB, anchorA: [0, 0] });
  expect(() => setJointServo(w, h, 0, 0, 1, 100)).toThrow();
  const j = addJoint(w, joint);
  const before = checksum(w);
  expect(() => setJointServo(w, j, 0, 0, 0, 100)).toThrow();
  expect(() => setJointServo(w, j, 0, 0, -1, 100)).toThrow();
  expect(getJoint(w, j)!.servo!.damping).toBe(20);
  expect(checksum(w)).toBe(before);
});
