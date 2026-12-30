import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  applyTorque,
  checksum,
  createScenario,
  createWasmStepper,
  getAngularVelocity,
  getClutchState,
  getJoint,
  getJointReaction,
  getPlanetaryState,
  loadScenario,
  removeBody,
  removePlanetary,
  restoreScenario,
  setBodyEnabled,
  snapshotScenario,
  step,
} from '../src/index';

const base = loadScenario(
  readFileSync(new URL('../../examples/clutch.yaml', import.meta.url), 'utf8'),
  'yaml'
).scenario;
const fixed = { fixed: true } as const;
const dt = 0.01;

// In both orders the left bearing breaks. Other bearing reactions should be
// exactly those of the surviving devices, independent of their handle order.
function bearings(reverse: boolean, release = true) {
  const specs = base.joints!.map((j) => (j.id === 'l' && release ? { ...j, breakTorque: 0.5 } : j));
  return reverse ? specs.reverse() : specs;
}
function gears(reverse: boolean, release = true) {
  const scene = createScenario({
    ...base,
    world: { ...base.world, solver: { iterations: 48 } },
    joints: bearings(reverse, release),
    clutches: [],
    planetaries: [
      { id: 'first', ports: ['l', 'r', fixed] },
      { id: 'second', ports: ['c', 'r', fixed] },
    ],
  });
  applyTorque(scene.world, scene.bodies.get('left')!, [30]);
  return scene;
}
for (const reverse of [false, true]) {
  const order = reverse ? 'surviving bearing first' : 'broken bearing first';
  it('clears a broken clutch and preserves independent brake and motor reactions, ' + order, () => {
    for (const advance of [step, createWasmStepper()]) {
      const scene = createScenario({
        ...base,
        planetaries: [],
        joints: bearings(reverse).map((j) =>
          j.id === 'r' ? { ...j, motorSpeed: 10, maxMotorTorque: 3 } : j
        ),
        clutches: [
          { id: 'pack', ports: ['l', 'r'], torqueLimit: 4 },
          { id: 'brake', ports: ['r', fixed], torqueLimit: 2 },
        ],
      });
      applyTorque(scene.world, scene.bodies.get('left')!, [30]);
      advance(scene.world, dt);
      const restored = restoreScenario(snapshotScenario(scene));
      for (const { world, joints, bodies } of [scene, restored]) {
        const right = joints.get('r')!;
        expect(getJoint(world, joints.get('l')!)).toBeUndefined();
        expect(() => getClutchState(world, 'pack')).toThrow(/unknown/);
        expect(getClutchState(world, 'brake').torques[0]).toBeCloseTo(-2, 11);
        expect(getJointReaction(world, right, 'clutch').torque[0]).toBeCloseTo(-2, 11);
        expect(getJointReaction(world, right, 'motor').torque[0]).toBeCloseTo(3, 11);
        expect(getJointReaction(world, right).torque[0]).toBeCloseTo(1, 11);
        // All three impulses still acted during the substep which broke the bearing.
        expect(getAngularVelocity(world, bodies.get('right')!)[0]).toBeCloseTo((5 * dt) / 3, 11);
        advance(world, dt);
      }
      expect(checksum(restored.world)).toBe(checksum(scene.world));
    }
  });
  it('retains the second gear train on breaking a shared shaft connection, ' + order, () => {
    for (const advance of [step, createWasmStepper()]) {
      const scene = gears(reverse);
      advance(scene.world, dt);
      const restored = restoreScenario(snapshotScenario(scene));
      for (const { world, joints } of [scene, restored]) {
        expect(getJoint(world, joints.get('l')!)).toBeUndefined();
        expect(() => getPlanetaryState(world, 'first')).toThrow(/unknown/);
        // omega_r = 2 omega_l = 2 omega_c yields alpha_l = 30 / (1+4*3+2).
        // The second train accelerates the carrier with +4 N m and loads r with -2.
        expect(getPlanetaryState(world, 'second').torques[1]).toBeCloseTo(-2, 10);
        for (const channel of ['planetary', undefined] as const)
          expect(getJointReaction(world, joints.get('r')!, channel).torque[0]).toBeCloseTo(-2, 10);
        expect(getJointReaction(world, joints.get('c')!, 'planetary').torque[0]).toBeCloseTo(4, 10);
        advance(world, dt);
      }
      expect(checksum(restored.world)).toBe(checksum(scene.world));
    }
  });
}

it('keeps independent gear reactions when a loaded checkpoint releases one connection', () => {
  const model = gears(false, false);
  step(model.world, dt);
  const data = snapshotScenario(model);
  for (const action of ['remove', 'disable', 'removeBody'] as const) {
    const { world, joints, bodies } = restoreScenario(data);
    const right = joints.get('r')!;
    expect(getJointReaction(world, right, 'planetary').torque[0]).toBeCloseTo(12, 10);
    if (action === 'disable') setBodyEnabled(world, bodies.get('left')!, false);
    else if (action === 'removeBody') removeBody(world, bodies.get('left')!);
    else removePlanetary(world, 'first');
    expect(getJointReaction(world, right, 'planetary').torque[0]).toBeCloseTo(-2, 10);
    expect(getJointReaction(world, right).torque[0]).toBeCloseTo(-2, 10);
    removePlanetary(world, 'second');
    expect(getJointReaction(world, right).torque[0]).toBeCloseTo(0, 10);
  }
});
it('tests simultaneous break thresholds against the full solved clutch load', () => {
  const { world, joints, bodies } = createScenario({
    ...base,
    joints: base.joints!.map((j) => ({ ...j, breakTorque: 3 })),
    clutches: [{ id: 'pack', ports: ['l', 'r'], torqueLimit: 4 }],
    planetaries: [],
  });
  applyTorque(world, bodies.get('left')!, [30]);
  step(world, dt);
  for (const id of ['l', 'r']) expect(getJoint(world, joints.get(id)!)).toBeUndefined();
  expect(() => getClutchState(world, 'pack')).toThrow(/unknown/);
  expect(getJoint(world, joints.get('c')!)).toBeDefined();
});
