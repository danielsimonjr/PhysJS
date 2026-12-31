import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWorld,
  getAngularVelocity,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  isSleeping,
  restoreMultibodyScenes,
  setAxisLocks,
  setKinematicOriginTarget,
  sleepBody,
  snapshotMultibodyScenes,
  stepMultibodyScene,
} from '../src/index';

const zero = [0, 0, 0];
const ball = {
  shape: { type: 'sphere' as const, radius: 0.25 },
  density: 1,
  contributesMass: false,
};

describe('multibody-to-rigid-body world joints', () => {
  it('conserves exact linear momentum and reports joint reaction for a slider linked to a dynamic body', () => {
    const world = createWorld({ dims: 3, gravity: zero });
    const slider = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 2,
          inertia: [1, 1, 1],
          speed: 3,
        },
      ],
    });
    const scene = createMultibodyScene(world, slider, new Map([['slide', [ball]]]));
    const linkHandle = scene.bodies.get('slide')!;
    const rigid = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [2, 0, 0],
    });
    const joint = addJoint(world, {
      type: 'distance',
      bodyA: linkHandle,
      bodyB: rigid,
      anchorA: [0, 0, 0],
      anchorB: [2, 0, 0],
      restLength: 2,
    });

    const dt = 0.01;
    stepMultibodyScene(scene, dt, { iterations: 40 });
    // Exact momentum transfer: m1*v1 = 2*3 = 6 kg*m/s -> common speed v = 6 / (2 + 1) = 2 m/s.
    expect(slider.velocity[0]!).toBeCloseTo(2, 8);
    expect(getLinearVelocity(world, rigid)[0]!).toBeCloseTo(2, 8);
    // Impulse on rigid body B is +2 N*s -> reaction force on B is +200 N along +X.
    expect(getJointReaction(world, joint).force[0]!).toBeCloseTo(200, 6);
  });

  it('conserves linear and angular momentum on an off-center spherical pin with a dynamic bar', () => {
    const world = createWorld({ dims: 3, gravity: zero });
    const slider = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 2,
          inertia: [1, 1, 1],
          speed: 3,
        },
      ],
    });
    const scene = createMultibodyScene(world, slider, new Map([['slide', [ball]]]));
    const linkHandle = scene.bodies.get('slide')!;
    const bar = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [0.5, 0.5, 0.5],
      position: [0, -0.5, 0],
    });
    addJoint(world, {
      type: 'spherical',
      bodyA: linkHandle,
      bodyB: bar,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
    });

    stepMultibodyScene(scene, 0.01, { iterations: 60 });
    const vLink = slider.velocity[0]!;
    const vBar = getLinearVelocity(world, bar)[0]!;
    const wBar = getAngularVelocity(world, bar)[2]!;
    // Effective inverse mass at pin: 1/2 (slider) + 1/1 (bar COM) + 0.5^2/0.5 (bar rot) = 2.0 -> J = 3 / 2 = 1.5 N*s.
    expect(vLink).toBeCloseTo(2.25, 6);
    expect(vBar).toBeCloseTo(1.5, 6);
    expect(wBar).toBeCloseTo(-1.5, 6);
    expect(2 * vLink + 1 * vBar).toBeCloseTo(6, 8);
  });

  it('supports static and kinematic rigid endpoints, axis locks, motors, ropes and breakage', () => {
    // 1. Static tether holds a vertical slider under gravity and reports tension reaction.
    const wStatic = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const body = createMultibody({
      gravity: [0, -10, 0],
      links: [
        {
          id: 'weight',
          type: 'prismatic',
          axis: [0, 1, 0],
          origin: [0, -1, 0],
          mass: 2,
          inertia: [1, 1, 1],
        },
      ],
    });
    const sStatic = createMultibodyScene(wStatic, body, new Map([['weight', [ball]]]));
    const ceiling = addBody(wStatic, { type: 'static', position: [0, 0, 0] });
    const tether = addJoint(wStatic, {
      type: 'distance',
      bodyA: ceiling,
      bodyB: sStatic.bodies.get('weight')!,
      anchorA: [0, 0, 0],
      anchorB: [0, -1, 0],
      restLength: 1,
    });
    for (let i = 0; i < 10; i++) stepMultibodyScene(sStatic, 0.01, { iterations: 40 });
    expect(Math.abs(body.position[0]!)).toBeLessThan(0.02);
    expect(getJointReaction(wStatic, tether).force[1]!).toBeGreaterThan(15);

    // 2. Kinematic rigid body pulls a multibody slider via a fixed joint.
    const wKin = createWorld({ dims: 3, gravity: zero });
    const mKin = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 1,
          inertia: [1, 1, 1],
        },
      ],
    });
    const sKin = createMultibodyScene(wKin, mKin, new Map([['slide', [ball]]]));
    const driver = addBody(wKin, { type: 'kinematic-position', position: [0, 0, 0] });
    addJoint(wKin, {
      type: 'fixed',
      bodyA: driver,
      bodyB: sKin.bodies.get('slide')!,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
    });
    setKinematicOriginTarget(wKin, driver, { position: [0.2, 0, 0] });
    stepMultibodyScene(sKin, 0.1, { iterations: 40 });
    expect(mKin.position[0]!).toBeCloseTo(0.2, 3);

    // 3. Motorized hinge on a multibody arm spins a dynamic rotor with equal-and-opposite recoil.
    const wMotor = createWorld({ dims: 3, gravity: zero });
    const arm = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'arm',
          type: 'revolute',
          mass: 1,
          inertia: [1, 1, 2],
        },
      ],
    });
    const sMotor = createMultibodyScene(wMotor, arm, new Map([['arm', [ball]]]));
    const rotor = addBody(wMotor, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
    const hinge = addJoint(wMotor, {
      type: 'hinge',
      bodyA: sMotor.bodies.get('arm')!,
      bodyB: rotor,
      anchorA: zero,
      axis: [0, 0, 1],
      motorSpeed: 6,
      maxMotorTorque: 100,
    });
    // First step is torque-limited: cap = 100 * 0.01 = 1 N*m*s -> d(wRotor - wArm) = (1/2 + 1/1) * 1 = 1.5 rad/s.
    stepMultibodyScene(sMotor, 0.01, { iterations: 40 });
    expect(getAngularVelocity(wMotor, rotor)[2]! - arm.velocity[0]!).toBeCloseTo(1.5, 5);
    expect(getJointReaction(wMotor, hinge, 'motor').torque[2]!).toBeCloseTo(100, 5);
    // Four more steps reach the 6 rad/s target speed with zero net angular momentum.
    for (let i = 0; i < 4; i++) stepMultibodyScene(sMotor, 0.01, { iterations: 40 });
    const wArm = arm.velocity[0]!;
    const wRotor = getAngularVelocity(wMotor, rotor)[2]!;
    expect(wRotor - wArm).toBeCloseTo(6, 5);
    expect(2 * wArm + 1 * wRotor).toBeCloseTo(0, 6);

    // 4. Rope stays slack below maxLength, pulls taut above maxLength, and breakForce detaches cleanly.
    const wRope = createWorld({ dims: 3, gravity: zero });
    const mRope = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 2,
          inertia: [1, 1, 1],
          speed: -2,
        },
      ],
    });
    const sRope = createMultibodyScene(wRope, mRope, new Map([['slide', [ball]]]));
    const load = addBody(wRope, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [1, 0, 0],
    });
    setAxisLocks(wRope, load, { translation: [false, true, true], rotation: true });
    const rope = addJoint(wRope, {
      type: 'rope',
      bodyA: sRope.bodies.get('slide')!,
      bodyB: load,
      anchorA: zero,
      anchorB: [1, 0, 0],
      maxLength: 2,
      breakForce: 10,
    });
    // Still slack (length 1 < 2): load stays stationary and rope stays intact.
    stepMultibodyScene(sRope, 0.1, { iterations: 20 });
    expect(getLinearVelocity(wRope, load)[0]!).toBeCloseTo(0, 10);
    expect(getJoint(wRope, rope)).toBeDefined();
    // Advance until taut (impulse = (2/3)*2 = 1.333 N*s => force = 13.33 N > breakForce 10 N).
    for (let i = 0; i < 6; i++) stepMultibodyScene(sRope, 0.1, { iterations: 20 });
    expect(getJoint(wRope, rope)).toBeUndefined();
  });

  it('couples multibody stops, wakes sleeping rigid bodies, propagates coupled rigid stacks and replays checkpoints', () => {
    // 1. Multibody slider against its own hard stop transmits impulse to linked dynamic body.
    const wStop = createWorld({ dims: 3, gravity: zero });
    const mStop = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          limits: [-0.5, 0],
          mass: 2,
          inertia: [1, 1, 1],
        },
      ],
    });
    const sStop = createMultibodyScene(wStop, mStop, new Map([['slide', [ball]]]));
    const pulled = addBody(wStop, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [1, 0, 0],
      linearVelocity: [4, 0, 0],
    });
    addJoint(wStop, {
      type: 'distance',
      bodyA: sStop.bodies.get('slide')!,
      bodyB: pulled,
      anchorA: zero,
      anchorB: [1, 0, 0],
      restLength: 1,
    });
    stepMultibodyScene(sStop, 0.01, { iterations: 40 });
    // Hard upper limit at 0 stops both slider and linked body.
    expect(mStop.velocity[0]!).toBeLessThanOrEqual(1e-6);
    expect(getLinearVelocity(wStop, pulled)[0]!).toBeLessThanOrEqual(1e-4);

    // 2. Waking sleeper + coupled rigid stack (link — bridge joint — bodyA — rigid joint — bodyB) + checkpoint replay.
    const wStack = createWorld({ dims: 3, gravity: zero });
    const mStack = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 2,
          inertia: [1, 1, 1],
          speed: 4,
        },
      ],
    });
    const sStack = createMultibodyScene(wStack, mStack, new Map([['slide', [ball]]]));
    const a = addBody(wStack, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [1, 0, 0],
    });
    const b = addBody(wStack, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [2, 0, 0],
    });
    addCollider(wStack, a, ball);
    addCollider(wStack, b, ball);
    addJoint(wStack, {
      type: 'distance',
      bodyA: sStack.bodies.get('slide')!,
      bodyB: a,
      anchorA: zero,
      anchorB: [1, 0, 0],
      restLength: 1,
    });
    addJoint(wStack, {
      type: 'distance',
      bodyA: a,
      bodyB: b,
      anchorA: [1, 0, 0],
      anchorB: [2, 0, 0],
      restLength: 1,
    });
    sleepBody(wStack, a);
    sleepBody(wStack, b);

    const checkpoint = snapshotMultibodyScenes([sStack]);
    stepMultibodyScene(sStack, 0.01, { iterations: 80, coupleRigidBodies: true });
    expect(isSleeping(wStack, a)).toBe(false);
    expect(isSleeping(wStack, b)).toBe(false);
    // Total mass = 2 + 1 + 1 = 4 kg, initial momentum = 2 * 4 = 8 -> all three move at 2 m/s!
    expect(mStack.velocity[0]!).toBeCloseTo(2, 4);
    expect(getLinearVelocity(wStack, a)[0]!).toBeCloseTo(2, 4);
    expect(getLinearVelocity(wStack, b)[0]!).toBeCloseTo(2, 4);
    const posAfter = getPosition(wStack, b)[0]!;
    const checkAfter = checksum(wStack);

    // Checkpoint restore replays bit-identically.
    restoreMultibodyScenes([sStack], checkpoint);
    stepMultibodyScene(sStack, 0.01, { iterations: 80, coupleRigidBodies: true });
    expect(getPosition(wStack, b)[0]!).toBe(posAfter);
    expect(checksum(wStack)).toBe(checkAfter);
  });
});
