import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  isSleeping,
  addJoint,
  applyForce,
  applyTorque,
  checksum,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  loadScenario,
  restore,
  setJointServo,
  setWheelSteering,
  setJointLimits,
  setJointMotor,
  setLinearVelocity,
  snapshot,
  step,
  type World,
} from '../src/index';

const run = (world: World, count: number, advance = step) => {
  for (let i = 0; i < count; i++) advance(world, 0.01);
};

describe('joint constraints', () => {
  it('a distance joint transfers momentum in compression and tension', () => {
    for (const vx of [-3, 3]) {
      const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const a = addBody(w, { type: 'dynamic', mass: 2 });
      const b = addBody(w, {
        type: 'dynamic',
        mass: 1,
        position: [2, 0, 0],
        linearVelocity: [vx, 0, 0],
      });
      const j = addJoint(w, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0, 0],
        anchorB: [2, 0, 0],
      });
      step(w, 0.1);
      expect(getLinearVelocity(w, a)[0]).toBeCloseTo(vx / 3, 10);
      expect(getLinearVelocity(w, b)[0]).toBeCloseTo(vx / 3, 10);
      expect(getJointReaction(w, j).force[0]).toBeCloseTo((-2 * vx) / 0.3, 10);
      run(w, 10);
      expect(getPosition(w, b)[0]! - getPosition(w, a)[0]!).toBeCloseTo(2, 10);
    }
  });
  it('a rope anticipates tautness without ever pushing during slack', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 2, position: [1, 0], linearVelocity: [2, 0] });
    const j = addJoint(w, {
      type: 'rope',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [1, 0],
      maxLength: 1.25,
    });
    step(w, 0.1);
    expect(getPosition(w, b)[0]).toBeCloseTo(1.2, 10);
    expect(getJointReaction(w, j).force[0]).toBe(0);
    step(w, 0.1);
    expect(getPosition(w, b)[0]).toBeCloseTo(1.25, 10);
    expect(getJointReaction(w, j).force[0]).toBeCloseTo(-30, 10);
    setLinearVelocity(w, b, [-3, 0]);
    step(w, 0.1);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(-3, 10);
    expect(getJointReaction(w, j).force[0]).toBe(0);
  });
  it('a driven rail resists gravity, caps its motor force and reverses at the limits', () => {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [1] });
    const j = addJoint(w, {
      type: 'prismatic',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      axis: [3, 0],
      limits: [-0.2, 0.5],
      motorSpeed: 2,
      maxMotorForce: 10,
    });
    applyTorque(w, b, [3]);
    step(w, 0.1);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0.5, 10);
    expect(getJointReaction(w, j).force).toEqual([10, 20]);
    expect(getJointReaction(w, j).torque[0]).toBeCloseTo(-3, 10);
    run(w, 80);
    expect(getPosition(w, b)[0]).toBeCloseTo(0.5, 10);
    expect(getPosition(w, b)[1]).toBeCloseTo(0, 10);
    setJointMotor(w, j, -2, 20);
    run(w, 80);
    expect(getPosition(w, b)[0]).toBeCloseTo(-0.2, 10);
    setJointMotor(w, j);
    setJointLimits(w, j);
    expect(getJoint(w, j)!.motor).toBeUndefined();
    expect(getJoint(w, j)!.limits).toBeUndefined();
    applyForce(w, b, [-4, 0]);
    step(w, 0.1);
    expect(getPosition(w, b)[0]).toBeCloseTo(-0.22, 10);
  });
  it('a cylindrical joint allows spin on a tilted sliding axis but blocks transverse movement', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      linearVelocity: [1, 1, 3],
      angularVelocity: [2, 0, 3],
    });
    addJoint(w, { type: 'cylindrical', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 1, 0] });
    run(w, 20);
    for (const v of [getLinearVelocity(w, b), getAngularVelocity(w, b)]) {
      expect(v[0]).toBeCloseTo(1, 9);
      expect(v[1]).toBeCloseTo(1, 9);
      expect(v[2]).toBeCloseTo(0, 9);
    }
  });
  it('a hinge motor respects a torque cap and angular stops in 3D', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [2, 2, 2] });
    const j = addJoint(w, {
      type: 'hinge',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      motorSpeed: 3,
      maxMotorTorque: 4,
      limits: [-0.3, 0.2],
    });
    step(w, 0.1);
    expect(getAngularVelocity(w, b)[1]).toBeCloseTo(0.2, 10);
    expect(getJointReaction(w, j).torque[1]).toBeCloseTo(4, 10);
    run(w, 80);
    expect(getRotation(w, b)[2]).toBeCloseTo(Math.sin(0.1), 10);
    setJointLimits(w, j, [-0.1, 0.5]);
    setJointMotor(w, j, -2, 10);
    run(w, 80);
    expect(getRotation(w, b)[2]).toBeCloseTo(-Math.sin(0.05), 10);
  });
  it('a scenario with a revolute joint replays identical motor and stop impulses through WASM', () => {
    const {
      world: w,
      joints,
      bodies,
    } = loadScenario(
      JSON.stringify({
        version: 1,
        world: { dims: 2, gravity: [0, 0] },
        assets: [
          { id: 'base', body: { type: 'static' } },
          { id: 'rotor', body: { type: 'dynamic', mass: 1, inertia: [1], rotation: [3] } },
        ],
        instances: [
          { id: 'a', asset: 'base' },
          { id: 'b', asset: 'rotor' },
        ],
        joints: [
          {
            id: 'drive',
            type: 'revolute',
            bodyA: 'a',
            bodyB: 'b',
            anchorA: [0, 0],
            motorSpeed: 2,
            maxMotorTorque: 10,
            limits: [0, 0.4],
          },
        ],
      })
    );
    const j = joints.get('drive')!;
    run(w, 10);
    const state = snapshot(w);
    run(w, 30);
    const result = checksum(w);
    expect(getRotation(w, bodies.get('b')!)[0]).toBeCloseTo(3.4 - 2 * Math.PI, 9);
    restore(w, state);
    expect(getJointReaction(w, j).torque[0]).toBeCloseTo(10, 9);
    run(w, 30, createWasmStepper());
    expect(checksum(w)).toBe(result);
  });
  it('spring, fixed, and revolute joints break when their reaction exceeds the threshold', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    const base = { bodyA: a, bodyB: b, anchorA: [0, 0] };
    const spring = addJoint(w, {
      ...base,
      type: 'spring',
      anchorB: [1, 0],
      restLength: 0,
      stiffness: 20,
      breakForce: 19,
    });
    run(w, 1);
    expect(getJoint(w, spring)).toBeUndefined();
    const pin = addJoint(w, { ...base, type: 'fixed', breakForce: 5 });
    applyForce(w, b, [100, 0]);
    run(w, 1);
    expect(getJoint(w, pin)).toBeUndefined();
    const motor = addJoint(w, {
      ...base,
      type: 'revolute',
      motorSpeed: 2,
      maxMotorTorque: 10,
      breakTorque: 9,
    });
    run(w, 1);
    expect(getJoint(w, motor)).toBeUndefined();
    expect(() => getJointReaction(w, motor)).toThrow(RangeError);
  });
  it('rejects invalid drive parameters atomically', () => {
    const w = createWorld({ dims: 2 });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1] });
    const base = { bodyA: a, bodyB: b, anchorA: [0, 0] };
    const j = addJoint(w, { ...base, type: 'prismatic', axis: [1, 0] });
    const before = checksum(w);
    expect(() => setJointLimits(w, j, [1, -1])).toThrow();
    expect(() => setJointMotor(w, j, 1)).toThrow();
    expect(() => setJointMotor(w, j, 1, -1)).toThrow();
    expect(() => addJoint(w, { ...base, type: 'distance', restLength: -1 })).toThrow();
    expect(() => addJoint(w, { ...base, type: 'revolute', limits: [-4, 0] })).toThrow();
    expect(() =>
      addJoint(w, { ...base, type: 'revolute', motorSpeed: 1, maxMotorForce: 3 })
    ).toThrow();
    expect(() => addJoint(w, { ...base, type: 'rope', breakForce: 0 })).toThrow();
    expect(checksum(w)).toBe(before);
  });
});

describe('wheel suspension', () => {
  it('couples backward Euler suspension with an independently driven axle', () => {
    const w = createWorld({ dims: 2, gravity: [0, -10] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [1] });
    const j = addJoint(w, {
      type: 'wheel',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      axis: [0, 1],
      limits: [-0.5, 0.1],
      stiffness: 100,
      damping: 20,
      motorSpeed: 3,
      maxMotorTorque: 4,
    });
    step(w, 0.1);
    // m(v1-v0) = h(mg - k h v1 - c v1)
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(-2 / (2 + 1 + 2), 10);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(0.4, 10);
    run(w, 250);
    expect(getPosition(w, b)[1]).toBeCloseTo(-0.2, 4);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(3, 10);
    setJointLimits(w, j, [-0.1, 0.1]);
    run(w, 50);
    expect(getPosition(w, b)[1]).toBeCloseTo(-0.1, 7);
    expect(getJointReaction(w, j).force[1]).toBeCloseTo(20, 6);
  });
  it('keeps a slow drive active below the sleep threshold', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [1] });
    addJoint(w, {
      type: 'revolute',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      motorSpeed: 0.01,
      maxMotorTorque: 1,
    });
    run(w, 120);
    expect(getRotation(w, b)[0]).toBeCloseTo(0.012, 9);
    expect(isSleeping(w, b)).toBe(false);
  });
});

describe('per-world solver tuning', () => {
  it('recovers from distance drift according to the requested Baumgarte factor', () => {
    for (const factor of [0, 0.25, 1]) {
      const w = createWorld({ dims: 2, gravity: [0, 0], solver: { jointBaumgarte: factor } });
      const a = addBody(w, { type: 'static' });
      const b = addBody(w, { type: 'dynamic', mass: 1, position: [2, 0] });
      addJoint(w, {
        type: 'distance',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0],
        anchorB: [2, 0],
        restLength: 1,
      });
      run(w, 1);
      expect(getPosition(w, b)[0]).toBeCloseTo(2 - factor, 10);
    }
  });
  it('configures sleep timing and warm starting independently in a scenario', () => {
    for (const enabled of [true, false]) {
      const { world: w } = loadScenario(
        JSON.stringify({
          version: 1,
          world: {
            dims: 2,
            gravity: [0, 0],
            solver: { sleeping: enabled, sleepTime: 0.02, warmStart: enabled, iterations: 2 },
          },
          assets: [],
          instances: [],
        })
      );
      const a = addBody(w, { type: 'static' });
      const b = addBody(w, { type: 'dynamic', position: [2, 0] });
      for (const body of [a, b])
        addCollider(w, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
      run(w, 1);
      expect(w.solver.cache.size).toBe(enabled ? 1 : 0);
      expect(isSleeping(w, b)).toBe(false);
      run(w, 1);
      expect(isSleeping(w, b)).toBe(enabled);
      const copy = createWorld({ dims: 2 });
      restore(copy, snapshot(w));
      expect(copy.solver.options?.iterations).toBe(2);
      expect(copy.solver.options?.sleeping).toBe(enabled);
      expect(copy.solver.options?.warmStart).toBe(enabled);
    }
  });
  it('extra sweeps reduce residual velocity in a chain of coupled joints', () => {
    function residual(iterations: number) {
      const world = createWorld({ dims: 2, gravity: [0, 0], solver: { iterations } });
      const a = addBody(world, { type: 'static' });
      const b = addBody(world, { type: 'dynamic', mass: 1 });
      const c = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
      addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0] });
      addJoint(world, { type: 'fixed', bodyA: b, bodyB: c, anchorA: [0, 0] });
      step(world, 0.1);
      return getLinearVelocity(world, c)[0]!;
    }
    expect(residual(1)).toBeCloseTo(0.5, 10);
    expect(residual(10)).toBeLessThan(0.001);
  });
  it('restores a snapshot without solver options using the original defaults', () => {
    const old = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(old, { type: 'static' });
    const b = addBody(old, { type: 'dynamic', mass: 1, position: [2, 0] });
    addJoint(old, {
      type: 'distance',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [2, 0],
      restLength: 1,
    });
    const { options: _ignored, ...legacy } = old.solver;
    const copy = createWorld({ dims: 2, solver: { jointBaumgarte: 0 } });
    restore(copy, snapshot({ ...old, solver: legacy }));
    step(copy, 0.1);
    expect(getPosition(copy, b)[0]).toBeCloseTo(1.5, 10);
  });
  it('rejects invalid and unknown solver controls', () => {
    const bad = (solver: Record<string, unknown>) => () => createWorld({ dims: 2, solver });
    expect(bad({ iterations: 0 })).toThrow();
    expect(bad({ iterations: 1.1 })).toThrow();
    expect(bad({ baumgarte: 1.01 })).toThrow();
    expect(bad({ slop: -1 })).toThrow();
    expect(bad({ warmStart: 0 })).toThrow();
    expect(bad({ sleeping: 0 })).toThrow();
    expect(bad({ typo: 1 })).toThrow();
  });
});

describe('spatial drives', () => {
  function rig() {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
    const a = addBody(w, { type: 'static' });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    return { w, b, base: { bodyA: a, bodyB: b, anchorA: [0, 0, 0] } };
  }
  it('a motor joint caps resultant force and torque for vector commands', () => {
    const { w, b, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'motor',
      linearVelocity: [3, -4, 0],
      angularVelocity: [0, 0, 5],
      maxMotorForce: 1,
      maxMotorTorque: 2,
    });
    step(w, 0.1);
    expect(getLinearVelocity(w, b)[0]).toBeCloseTo(0.06, 10);
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(-0.08, 10);
    expect(getAngularVelocity(w, b)[2]).toBeCloseTo(0.2, 10);
    expect(Math.hypot(...getJointReaction(w, j).force)).toBeCloseTo(1, 10);
    expect(Math.hypot(...getJointReaction(w, j).torque)).toBeCloseTo(2, 10);
  });
  it('a parallel spring permits translation and spin while resisting tilt', () => {
    const { w, b, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'parallel',
      axis: [0, 1, 0],
      stiffness: 100,
      damping: 20,
      maxTorque: 2,
    });
    setLinearVelocity(w, b, [1, 2, 3]);
    applyTorque(w, b, [8, 4, 0]);
    step(w, 0.1);
    expect(getLinearVelocity(w, b)).toEqual([1, 2, 3]);
    expect(getAngularVelocity(w, b)[1]).toBeCloseTo(0.4, 9);
    expect(getJointReaction(w, j).torque[0]).toBeCloseTo(-2, 9);
    run(w, 200);
    expect(Math.abs(getRotation(w, b)[1]!)).toBeLessThan(0.001);
  });
  it('a 3D wheel steers around its suspension axis independently of spin', () => {
    const { w, b, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'wheel',
      axis: [0, 1, 0],
      axle: [0, 0, 1],
      stiffness: 50,
      damping: 3,
    });
    setWheelSteering(w, j, Math.PI / 6);
    run(w, 60);
    expect(getRotation(w, b)[2]).toBeCloseTo(Math.sin(Math.PI / 12), 8);
    setJointMotor(w, j, 2, 50);
    run(w, 20);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(1, 8);
    expect(getAngularVelocity(w, b)[2]).toBeCloseTo(Math.sqrt(3), 8);
    expect(() =>
      addJoint(w, { ...base, type: 'wheel', axis: [0, 1, 0], axle: [0, 1, 0] })
    ).toThrow();
  });
  it('servo drives converge to limited linear and angular positions', () => {
    const { w, b, base } = rig();
    const j = addJoint(w, {
      ...base,
      type: 'cylindrical',
      axis: [1, 0, 0],
      motorTarget: 0.4,
      motorStiffness: 100,
      motorDamping: 20,
      maxMotorForce: 10,
    });
    run(w, 250);
    expect(getPosition(w, b)[0]).toBeCloseTo(0.4, 5);
    setJointServo(w, j, -0.5, 100, 20, 100);
    run(w, 250);
    expect(getPosition(w, b)[0]).toBeCloseTo(-0.5, 5);
    const next = rig();
    const hinge = addJoint(next.w, {
      ...next.base,
      type: 'hinge',
      axis: [0, 0, 1],
      limits: [-0.3, 0.3],
    });
    setJointServo(next.w, hinge, -1, 100, 20, 100);
    run(next.w, 100);
    expect(getRotation(next.w, next.b)[3]).toBeCloseTo(-Math.sin(0.15), 7);
  });
});
