import { expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  applyTorque,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getJointReaction,
  getUniversalJointState,
  JOINT_TYPES,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setRotation,
  snapshotScenario,
  step,
  type JointDescriptor,
  type JointTypeName,
} from '../src/index';

const type: JointTypeName = 'universal';
const joint = { type, anchorA: [0, 0, 0], axis: [4, 0, 0], secondaryAxis: [0, 2, 0] } as const;
function setup() {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const bodyA = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [2, 2, 2],
    angularVelocity: [1, 0, 4],
  });
  const bodyB = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [3, 3, 3],
    angularVelocity: [0, 2, -1],
  });
  const descriptor: JointDescriptor = { ...joint, bodyA, bodyB };
  return { world, descriptor, bodyA, bodyB };
}

it('registers the 3D two-journal constraint and rejects invalid assembly directions', () => {
  const row = JOINT_TYPES.find((r) => r.name === type)!;
  expect(row.dims).toEqual([3]);
  expect(row.angular).toBe('universal');
  expect(row.linear).toBe('locked');
  const { world, descriptor, bodyA, bodyB } = setup();
  const { secondaryAxis: _, ...missing } = descriptor;
  expect(() => addJoint(world, missing)).toThrow(/secondaryAxis/);
  expect(() => addJoint(world, { ...descriptor, axis: [0, 0, 0] })).toThrow();
  for (const secondaryAxis of [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, NaN, 0],
  ])
    expect(() => addJoint(world, { ...descriptor, secondaryAxis })).toThrow();
  expect(() => addJoint(createWorld({ dims: 2 }), descriptor)).toThrow(/3-D/);
  const other = addJoint(world, { type: 'spherical', bodyA, bodyB, anchorA: [0, 0, 0] });
  expect(() => getUniversalJointState(world, other)).toThrow(/universal/);
});

for (const wasm of [false, true]) {
  it(
    'balances angular momentum while eliminating only the constrained spin ' +
      (wasm ? 'Wasm' : 'TS'),
    () => {
      const { world, descriptor, bodyA, bodyB } = setup();
      const link = addJoint(world, descriptor);
      const state = getUniversalJointState(world, link);
      expect(state.axisA).toEqual([1, 0, 0]);
      expect(state.axisB).toEqual([0, 1, 0]);
      const advance = wasm ? createWasmStepper() : step;
      const dt = 1e-3;
      advance(world, dt);
      const a = getAngularVelocity(world, bodyA),
        b = getAngularVelocity(world, bodyB);
      expect(a[2]!).toBeCloseTo(1, 10);
      expect(b[2]!).toBeCloseTo(1, 10);
      expect(a[0]!).toBeCloseTo(1, 10);
      expect(b[1]!).toBeCloseTo(2, 10);
      expect(getJointReaction(world, link).torque[2]! * dt).toBeCloseTo(6, 10);
      expect(getUniversalJointState(world, link).drift).toBeLessThan(1e-12);
    }
  );
}

it('recovers a deterministic finite row at either journal pole after teleporting a body', () => {
  for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI / 2 - 1e-12]) {
    const { world, descriptor, bodyB } = setup();
    const link = addJoint(world, descriptor);
    setRotation(world, bodyB, [Math.cos(0.5 * angle), 0, 0, Math.sin(0.5 * angle)]);
    expect(Math.abs(getUniversalJointState(world, link).error)).toBeCloseTo(Math.PI / 2, 9);
    for (let i = 0; i < 12; i++) step(world, 0.001);
    const s = getUniversalJointState(world, link);
    expect(
      [...s.axisA, ...s.axisB, ...getJointReaction(world, link).torque].every(Number.isFinite)
    ).toBe(true);
    expect(Math.abs(s.error)).toBeLessThan(0.3);
  }
});

it('keeps named joint frames and off-center anchors across YAML, JSON and a running checkpoint', () => {
  const scenario = {
    version: 1,
    world: { dims: 3, gravity: [0, 0, 0] },
    assets: [{ id: 'rotor', body: { type: 'dynamic', mass: 2, inertia: [1, 1, 1] } }],
    instances: [
      { id: 'a', asset: 'rotor', position: [0, 0, -0.1] },
      { id: 'b', asset: 'rotor', position: [0, 0, 0.1] },
    ],
    joints: [{ ...joint, id: 'yoke', bodyA: 'a', bodyB: 'b' }],
  };
  const first = loadScenario(JSON.stringify(scenario), 'json');
  const scene = loadScenario(serializeScenario(first.scenario, 'yaml'), 'yaml');
  const handle = scene.joints.get('yoke')!;
  applyTorque(scene.world, scene.bodies.get('a')!, [2, 0, 10]);
  step(scene.world, 0.001);
  const copy = restoreScenario(snapshotScenario(scene));
  for (const s of [scene, copy]) step(s.world, 0.001);
  expect(checksum(copy.world)).toBe(checksum(scene.world));
  const result = getUniversalJointState(copy.world, handle);
  expect(result.drift).toBeLessThan(1e-8);
  expect(Math.abs(result.error)).toBeLessThan(1e-8);
  expect(Math.abs(getAngularVelocity(copy.world, copy.bodies.get('b')!)[2]!)).toBeGreaterThan(
    0.001
  );
});
