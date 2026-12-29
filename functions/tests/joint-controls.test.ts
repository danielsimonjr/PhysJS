import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  applyTorque,
  checksum,
  createWorld,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  restore,
  setAngularVelocity,
  setJointLimits,
  setJointMotor,
  setRotation,
  setWheelSteering,
  snapshot,
  step,
  type World,
  getPogoState,
  getSphericalAngles,
  getWheelState,
  setMoverDrive,
  setPogoSpring,
  setSphericalDrive,
  setSphericalLimits,
  setWheelSteeringLimits,
  setWheelSuspension,
} from '../src/index';

function run(world: World, count: number) {
  for (let i = 0; i < count; i++) step(world, 0.01);
}

function rig() {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const bodyA = addBody(world, { type: 'static' });
  const bodyB = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
  return { world, base: { bodyA, bodyB, anchorA: [0, 0, 0] } };
}

describe('planar character constraints', () => {
  it('drives centres with independent caps and conserves linear momentum without torque', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const bodyA = addBody(w, { type: 'dynamic', mass: 2, inertia: [1] });
    const bodyB = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    const j = addJoint(w, {
      type: 'mover',
      bodyA,
      bodyB,
      anchorA: [4, 1],
      linearVelocity: [5, -5],
      maxVelocityForce: [10, 2],
    });
    step(w, 0.1);
    expect(getJointReaction(w, j).force).toEqual([10, -2]);
    expect(getLinearVelocity(w, bodyA)).toEqual([-0.5, 0.1]);
    expect(getLinearVelocity(w, bodyB)).toEqual([1, -0.2]);
    expect(getAngularVelocity(w, bodyB)).toEqual([0]);
    setMoverDrive(w, j, [0, 8], [10, 0]);
    step(w, 0.1);
    expect(getLinearVelocity(w, bodyB)[0]).toBeCloseTo(0, 10);
    expect(getLinearVelocity(w, bodyB)[1]).toBeCloseTo(-0.2, 10);
  });

  it('uses a separate lift axis and contact normal, limits pull and replays spring state', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const bodyA = addBody(w, { type: 'static' });
    const bodyB = addBody(w, { type: 'dynamic', mass: 1, position: [0, 1] });
    const j = addJoint(w, {
      type: 'pogo',
      bodyA,
      bodyB,
      anchorA: [0, 0],
      anchorB: [0, 1],
      normal: [3, 4],
      restLength: 2,
      hertz: 5 / Math.PI,
      dampingRatio: 1,
      maxCompressionForce: 2,
      maxTensionForce: 1,
      impulse: 10,
      velocity: 2,
    });
    step(w, 0.1);
    const state = getPogoState(w, j);
    // omega * dt = 1. Backward Euler gives (2 + 10) / (1 + 2 + 1).
    expect(state.velocity).toBeCloseTo(3, 10);
    expect(state.impulse).toBeCloseTo(0.2, 10);
    expect(state.length).toBeCloseTo(1.016, 10);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(1.2, 10);
    expect(getJointReaction(w, j).force[1]).toBeCloseTo(1.6, 10);
    setPogoSpring(w, j, 0, 5 / Math.PI, 1);
    step(w, 0.1);
    expect(getPogoState(w, j).impulse).toBeCloseTo(-0.1, 10);
    const checkpoint = snapshot(w);
    run(w, 20);
    const after = checksum(w);
    restore(w, checkpoint);
    run(w, 20);
    expect(checksum(w)).toBe(after);
    setPogoSpring(w, j, 1, 0, 0);
    step(w, 0.1);
    expect(getPogoState(w, j).impulse).toBe(0);
    expect(getJointReaction(w, j).force).toEqual([0, 0]);
  });

  it('a warm start never adds a free impulse and tension defaults to zero', () => {
    for (const warmStart of [true, false]) {
      const w = createWorld({ dims: 2, gravity: [0, 0], solver: { warmStart } });
      const bodyA = addBody(w, { type: 'static' });
      const bodyB = addBody(w, { type: 'dynamic', mass: 1, position: [0, 3] });
      const j = addJoint(w, {
        type: 'pogo',
        bodyA,
        bodyB,
        anchorA: [0, 0],
        anchorB: [0, 3],
        normal: [0, 1],
        restLength: 1,
        hertz: 2,
        maxCompressionForce: 100,
        impulse: 3,
      });
      step(w, 0.1);
      expect(getPogoState(w, j).impulse).toBeCloseTo(0, 10);
      expect(getPosition(w, bodyB)).toEqual([0, 3]);
    }
  });
});

describe('spherical controls', () => {
  it('bounds the resultant motor torque and enforces swing and twist independently', () => {
    const { world: w, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'spherical',
      motorVelocity: [3, 4, 0],
      maxMotorTorque: 10,
      coneAngle: 0.3,
    });
    step(w, 0.1);
    expect(getJointReaction(w, j).torque[0]).toBeCloseTo(6, 10);
    expect(getJointReaction(w, j).torque[1]).toBeCloseTo(8, 10);
    run(w, 80);
    expect(getSphericalAngles(w, j).coneAngle).toBeCloseTo(0.3, 5);
    setSphericalLimits(w, j, { coneAngle: 0, twistLimits: [-0.2, 0.4] });
    setSphericalDrive(w, j, { motorVelocity: [0, 0, 2], maxMotorTorque: 10 });
    run(w, 120);
    expect(getSphericalAngles(w, j).twistAngle).toBeCloseTo(0.4, 5);
    expect(getSphericalAngles(w, j).coneAngle).toBeCloseTo(0, 5);
    setSphericalDrive(w, j, { motorVelocity: [0, 0, -3], maxMotorTorque: 50 });
    run(w, 100);
    expect(getSphericalAngles(w, j).twistAngle).toBeCloseTo(-0.2, 5);
    setSphericalLimits(w, j);
    run(w, 20);
    expect(getSphericalAngles(w, j).twistAngle).toBeLessThan(-0.5);
  });

  it('decomposes simultaneous swing and twist and uses a body-relative target', () => {
    const { world: w, base } = rig();
    const j = addJoint(w, { ...base, type: 'spherical' });
    const c = Math.cos(0.2),
      s = Math.sin(0.2),
      t = Math.cos(0.3),
      u = Math.sin(0.3);
    // Rotation about x by 0.4 after rotation about z by 0.6.
    setRotation(w, base.bodyB, [c * t, s * t, -s * u, c * u]);
    expect(getSphericalAngles(w, j).coneAngle).toBeCloseTo(0.4, 10);
    expect(getSphericalAngles(w, j).twistAngle).toBeCloseTo(0.6, 10);
    setSphericalLimits(w, j, { coneAngle: 0.2, twistLimits: [0.1, 0.3] });
    run(w, 80);
    expect(getSphericalAngles(w, j).coneAngle).toBeLessThanOrEqual(0.201);
    expect(getSphericalAngles(w, j).twistAngle).toBeLessThanOrEqual(0.301);
    setSphericalLimits(w, j);
    setRotation(w, base.bodyA, [c, s, 0, 0]);
    setSphericalDrive(w, j, { hertz: 5, dampingRatio: 1, targetRotation: [-t, 0, 0, -u] });
    run(w, 120);
    expect(getSphericalAngles(w, j).coneAngle).toBeCloseTo(0, 6);
    expect(getSphericalAngles(w, j).twistAngle).toBeCloseTo(0.6, 6);
    setSphericalDrive(w, j);
    setAngularVelocity(w, base.bodyB, [0, 0, 1]);
    step(w, 0.1);
    expect(getAngularVelocity(w, base.bodyB)[2]).toBeCloseTo(1, 10);
  });

  it('recovers from opposite joint axes with finite velocities', () => {
    const { world: w, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'spherical',
      axis: [0, 1, 0],
      coneAngle: 0,
      twistLimits: [-0.3, 0.3],
    });
    setRotation(w, base.bodyB, [0, 1, 0, 0]);
    run(w, 100);
    expect(getSphericalAngles(w, j).coneAngle).toBeCloseTo(0, 6);
  });
});

describe('wheel controls', () => {
  it('enforces separate steering stops, drive effort, spin speed and suspension travel', () => {
    const { world: w, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'wheel',
      axis: [0, 1, 0],
      axle: [0, 0, 1],
      steeringHertz: 3,
      steeringDampingRatio: 1,
      steeringAngle: 0.4,
      maxSteeringTorque: 2,
      steeringLimits: [-0.1, 0.2],
      restLength: 1,
      suspensionHertz: 2,
      suspensionDampingRatio: 1,
      limits: [-0.1, 0.3],
      motorSpeed: 3,
      maxMotorTorque: 8,
    });
    step(w, 0.1);
    expect(getJointReaction(w, j).torque[1]).toBeCloseTo(2, 10);
    expect(getJointReaction(w, j).torque[2]).toBeCloseTo(8, 10);
    expect(getJointReaction(w, j, 'steering').torque[1]).toBeCloseTo(2, 10);
    expect(getJointReaction(w, j, 'motor').torque[2]).toBeCloseTo(8, 10);
    expect(getJointReaction(w, j, 'motor').torque[1]).toBeCloseTo(0, 10);
    run(w, 150);
    let state = getWheelState(w, j);
    expect(state.travel).toBeCloseTo(0.3, 6);
    expect(state.steeringAngle).toBeCloseTo(0.2, 5);
    expect(state.spinSpeed).toBeCloseTo(3, 5);
    setJointLimits(w, j);
    setWheelSuspension(w, j, 4, 1);
    setWheelSteering(w, j, -0.5);
    run(w, 150);
    state = getWheelState(w, j);
    expect(state.travel).toBeCloseTo(1, 6);
    expect(state.steeringAngle).toBeCloseTo(-0.1, 5);
    setWheelSteeringLimits(w, j);
    setWheelSteering(w, j, -0.3, {});
    run(w, 100);
    expect(getWheelState(w, j).steeringAngle).toBeCloseTo(-0.3, 5);
    setWheelSteering(w, j, 0, { steeringHertz: 0 });
    setJointMotor(w, j);
    applyTorque(w, base.bodyB, [0, 2, 0]);
    step(w, 0.1);
    expect(getAngularVelocity(w, base.bodyB)[1]).toBeCloseTo(0.2, 5);
  });
});

it('rejects invalid controls atomically including updates and dimension errors', () => {
  const { world: w, base } = rig();
  const j = addJoint(w, { ...base, type: 'spherical' });
  const before = checksum(w);
  expect(() => setSphericalLimits(w, j, { twistLimits: [0.3, -0.3] })).toThrow();
  expect(() => setSphericalLimits(w, j, { coneAngle: 3.2 })).toThrow();
  expect(() => setSphericalDrive(w, j, { motorVelocity: [1, 2, 3] })).toThrow();
  expect(() => setSphericalDrive(w, j, { hertz: 1, targetRotation: [0, 0, 0, 0] })).toThrow();
  expect(() =>
    addJoint(w, { ...base, type: 'mover', linearVelocity: [1, 2], maxVelocityForce: [1, 2] })
  ).toThrow();
  expect(() =>
    addJoint(w, {
      ...base,
      type: 'wheel',
      axis: [0, 1, 0],
      axle: [0, 0, 1],
      steeringDampingRatio: 1,
    })
  ).toThrow();
  expect(() =>
    addJoint(w, {
      ...base,
      type: 'wheel',
      axis: [0, 1, 0],
      axle: [0, 0, 1],
      suspensionHertz: 1,
      stiffness: 2,
    })
  ).toThrow();
  expect(checksum(w)).toBe(before);
  const world = createWorld({ dims: 2 });
  const planar = {
    bodyA: addBody(world, { type: 'static' }),
    bodyB: addBody(world, { type: 'dynamic', mass: 1 }),
    anchorA: [0, 0],
  };
  expect(() => addJoint(world, { ...planar, type: 'spherical', coneAngle: 0.1 })).toThrow();
  expect(() =>
    addJoint(world, { ...planar, type: 'mover', linearVelocity: [1, 2], maxVelocityForce: [1, -1] })
  ).toThrow();
  expect(() =>
    addJoint(world, { ...planar, type: 'pogo', normal: [0, 0], maxCompressionForce: 1, hertz: 2 })
  ).toThrow();
});
