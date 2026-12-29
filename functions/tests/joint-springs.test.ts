import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  checksum,
  createWorld,
  findContacts,
  getAngularVelocity,
  getJointCoordinate,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  removeJoint,
  setJointMotor,
  setJointLimits,
  setJointSpring,
  setMotorDrive,
  setRotation,
  setPosition,
  step,
  type World,
} from '../src/index';

const run = (world: World, count: number) => {
  for (let i = 0; i < count; i++) step(world, 0.01);
};

function planar() {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(w, { type: 'static' });
  const bodyB = addBody(w, { type: 'dynamic', mass: 2, inertia: [1] });
  return { w, base: { bodyA, bodyB, anchorA: [0, 0] } };
}

describe('joint springs and travel', () => {
  it('projects distance spring tension and compression and controls length with a motor', () => {
    const { w, base } = planar();
    setPosition(w, base.bodyB, [2, 0]);
    const j = addJoint(w, {
      ...base,
      type: 'distance',
      anchorB: [2, 0],
      restLength: 1,
      hertz: 10,
      dampingRatio: 1,
      lowerSpringForce: -6,
      upperSpringForce: 4,
    });
    step(w, 0.1);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(-6, 9);
    expect(getJointReaction(w, j, 'spring').force[0]).toBeCloseTo(-6, 9);
    expect(getJointCoordinate(w, j).speed).toBeCloseTo(-0.3, 9);
    setJointSpring(w, j, { hertz: 10, restLength: 3, lowerSpringForce: -6, upperSpringForce: 4 });
    step(w, 0.1);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(4, 9);
    setJointSpring(w, j, { hertz: 0 });
    setJointLimits(w, j, [1.5, 2.5]);
    setJointMotor(w, j, 2, 80);
    run(w, 100);
    expect(getJointCoordinate(w, j).position).toBeCloseTo(2.5, 7);
    expect(getJointReaction(w, j, 'motor').force[0]).toBeCloseTo(80, 8);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(0, 8);
    setJointMotor(w, j, -2, 80);
    run(w, 100);
    expect(getJointCoordinate(w, j).position).toBeCloseTo(1.5, 7);
    setJointMotor(w, j);
    setJointSpring(w, j, { hertz: 5, dampingRatio: 1, restLength: 2 });
    run(w, 100);
    expect(getJointCoordinate(w, j).position).toBeCloseTo(2, 5);
  });

  it('tracks prismatic and revolute targets while respecting stops and independent motors', () => {
    for (const rotary of [false, true]) {
      const { w, base } = planar();
      const j = addJoint(w, {
        ...base,
        ...(rotary
          ? { type: 'revolute' as const, targetAngle: 0.4 }
          : { type: 'prismatic' as const, axis: [1, 0], targetTranslation: 0.4 }),
        hertz: 5,
        dampingRatio: 1,
        limits: [-0.2, 0.3],
      });
      run(w, 100);
      expect(getJointCoordinate(w, j).position).toBeCloseTo(0.3, 5);
      setJointSpring(w, j, {
        hertz: 5,
        dampingRatio: 1,
        ...(rotary ? { targetAngle: -0.1 } : { targetTranslation: -0.1 }),
      });
      run(w, 100);
      expect(getJointCoordinate(w, j).position).toBeCloseTo(-0.1, 5);
      setJointMotor(w, j, 1, 1000);
      step(w, 0.01);
      expect(getJointCoordinate(w, j).speed).toBeCloseTo(1, 6);
      setJointMotor(w, j);
      run(w, 100);
      expect(getJointCoordinate(w, j).position).toBeCloseTo(-0.1, 5);
    }
  });

  it('uses independent compliance in the linear and angular weld rows', () => {
    const { w, base } = planar();
    const j = addJoint(w, {
      ...base,
      type: 'fixed',
      linearHertz: 5 / Math.PI,
      linearDampingRatio: 1,
    });
    setPosition(w, base.bodyB, [1, 0]);
    setRotation(w, base.bodyB, [0.3]);
    step(w, 0.1);
    // The linear spring has omega*dt=1, so v = -10 / (1 + 2 + 1) m/s.
    expect(getLinearVelocity(w, base.bodyB)[0]).toBeCloseTo(-2.5, 10);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(-50, 9);
    expect(getAngularVelocity(w, base.bodyB)[0]).toBeLessThan(0);
    setJointSpring(w, j, { angularHertz: 4, angularDampingRatio: 1, linearHertz: 0 });
    run(w, 120);
    expect(getPosition(w, base.bodyB)[0]).toBeCloseTo(0, 5);
    expect(getRotation(w, base.bodyB)[0]).toBeCloseTo(0, 5);
  });

  it('limits vector motor springs separately from the velocity drive', () => {
    const { w, base } = planar();
    const j = addJoint(w, {
      ...base,
      type: 'motor',
      linearHertz: 10,
      maxSpringForce: 5,
      angularHertz: 10,
      maxSpringTorque: 3,
    });
    setPosition(w, base.bodyB, [3, 4]);
    setRotation(w, base.bodyB, [0.4]);
    step(w, 0.1);
    const reaction = getJointReaction(w, j);
    expect(reaction.force[0]).toBeCloseTo(-3, 8);
    expect(reaction.force[1]).toBeCloseTo(-4, 8);
    expect(reaction.torque[0]).toBeCloseTo(-3, 8);
    setJointSpring(w, j);
    setMotorDrive(w, j, {
      linearVelocity: [0, 0],
      maxMotorForce: 20,
      angularVelocity: [0],
      maxMotorTorque: 20,
    });
    step(w, 0.1);
    expect(Math.hypot(...getLinearVelocity(w, base.bodyB))).toBeCloseTo(0, 9);
    expect(getAngularVelocity(w, base.bodyB)[0]).toBeCloseTo(0, 9);
    setMotorDrive(w, j);
    step(w, 0.1);
    expect(getJointReaction(w, j).force).toEqual([0, 0]);
  });

  it('frequency-based parallel alignment leaves spin and translation free', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      linearVelocity: [1, 0, 0],
    });
    const j = addJoint(w, {
      type: 'parallel',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      hertz: 3,
      dampingRatio: 1,
    });
    setRotation(w, b, [Math.cos(0.2), Math.sin(0.2), 0, 0]);
    run(w, 120);
    expect(getRotation(w, b)[1]).toBeCloseTo(0, 5);
    expect(getPosition(w, b)[0]).toBeCloseTo(1.2, 7);
    expect(getJointReaction(w, j).force).toEqual([0, 0, 0]);
  });

  it('filters collisions with no linear or angular constraint', () => {
    const { w, base } = planar();
    for (const body of [base.bodyA, base.bodyB])
      addCollider(w, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
    const j = addJoint(w, { ...base, type: 'filter' });
    expect(findContacts(w)).toHaveLength(0);
    setPosition(w, base.bodyB, [1, 0]);
    setRotation(w, base.bodyB, [0.5]);
    step(w, 0.1);
    expect(getPosition(w, base.bodyB)).toEqual([1, 0]);
    expect(getRotation(w, base.bodyB)[0]).toBeCloseTo(0.5, 9);
    expect(getJointReaction(w, j).force).toEqual([0, 0]);
    removeJoint(w, j);
    expect(findContacts(w)).toHaveLength(1);
  });

  it('rejects invalid spring combinations and updates without changing the world', () => {
    const { w, base } = planar();
    const d = addJoint(w, { ...base, type: 'distance' });
    const before = checksum(w);
    expect(() => setJointLimits(w, d, [-1, 2])).toThrow();
    expect(() => setJointSpring(w, d, { hertz: 2, lowerSpringForce: 3 })).toThrow();
    expect(() => setJointSpring(w, d, { targetTranslation: 3 })).toThrow();
    expect(() => addJoint(w, { ...base, type: 'motor', linearHertz: 3 })).toThrow();
    expect(() => addJoint(w, { ...base, type: 'revolute', targetAngle: 1 })).toThrow();
    expect(() => addJoint(w, { ...base, type: 'fixed', angularDampingRatio: 1 })).toThrow();
    expect(checksum(w)).toBe(before);
  });
});
