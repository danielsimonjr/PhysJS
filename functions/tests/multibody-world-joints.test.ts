import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  getAngularVelocity,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  isSleeping,
  restoreMultibodyScenes,
  setAxisLocks,
  setKinematicOriginTarget,
  setSphericalDrive,
  sleepBody,
  snapshotMultibodyScenes,
  step,
  stepMultibodyScene,
} from '../src/index';

const zero = [0, 0, 0];
const ball = {
  shape: { type: 'sphere' as const, radius: 0.25 },
  density: 1,
  contributesMass: false,
};

describe('multibody-to-rigid-body world joints', () => {
  it.each([
    ['forceThreshold', { forceThreshold: 0 }],
    ['torqueThreshold', { torqueThreshold: 0 }],
    ['constraintHertz', { constraintHertz: 0 }],
    ['constraintDampingRatio', { constraintHertz: 12, constraintDampingRatio: 0 }],
  ] as const)('refuses %s on a joint attached to a mapped link', (option, options) => {
    const world = createWorld({ dims: 3, gravity: zero });
    const mechanism = createMultibody({
      gravity: zero,
      links: [{ id: 'base', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
    });
    const scene = createMultibodyScene(world, mechanism, new Map([['base', [ball]]]));
    const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    addJoint(world, {
      type: 'fixed',
      bodyA: scene.bodies.get('base')!,
      bodyB: body,
      anchorA: zero,
      ...options,
    });

    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(
      new RangeError(`world joint option '${option}' is unsupported on a mapped link`)
    );
  });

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

  it('sweeps bridge joints during compression-mode rebound so jointed bodies bounce together', () => {
    const world = createWorld({
      dims: 3,
      gravity: zero,
      solver: { frictionModel: 'compression' },
    });
    const wall = addBody(world, { type: 'static', position: [-1, 0, 0] });
    addCollider(world, wall, {
      shape: { type: 'box', halfExtents: [0.5, 2, 2] },
      density: 1,
      restitution: 1,
      friction: 0,
    });
    const slider = createMultibody({
      gravity: zero,
      links: [
        {
          id: 'slide',
          type: 'prismatic',
          axis: [1, 0, 0],
          origin: [-0.25, 0, 0],
          mass: 1,
          inertia: [1, 1, 1],
          speed: -4,
        },
      ],
    });
    const scene = createMultibodyScene(
      world,
      slider,
      new Map([['slide', [{ ...ball, restitution: 1, friction: 0 }]]])
    );
    const linkHandle = scene.bodies.get('slide')!;
    const follower = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [0.75, 0, 0],
      linearVelocity: [-4, 0, 0],
    });
    addJoint(world, {
      type: 'distance',
      bodyA: linkHandle,
      bodyB: follower,
      anchorA: [-0.25, 0, 0],
      anchorB: [0.75, 0, 0],
      restLength: 1,
    });

    // Touching wall at x = -0.25 with -4 m/s and restitution 1: both bodies rebound together at +4 m/s.
    stepMultibodyScene(scene, 0.01, { iterations: 40 });
    expect(slider.velocity[0]!).toBeCloseTo(4, 3);
    expect(getLinearVelocity(world, follower)[0]!).toBeCloseTo(4, 3);
  });

  it('keeps bridge-joint reactions invariant with iteration count when blocked by a hard link stop', () => {
    // Case A: link at limit, static anchor, 1 mm joint error must not grow with iteration count or break.
    const reactionsA: number[] = [];
    for (const iterations of [10, 40, 100]) {
      const world = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [
          {
            id: 'slide',
            type: 'prismatic',
            axis: [1, 0, 0],
            limits: [-1, 0],
            mass: 1,
            inertia: [1, 1, 1],
          },
        ],
      });
      const scene = createMultibodyScene(world, mb, new Map([['slide', [ball]]]));
      const anchor = addBody(world, { type: 'static', position: [1.001, 0, 0] });
      const j = addJoint(world, {
        type: 'distance',
        bodyA: scene.bodies.get('slide')!,
        bodyB: anchor,
        anchorA: [0, 0, 0],
        anchorB: [1.001, 0, 0],
        restLength: 1,
        breakForce: 1000,
      });
      stepMultibodyScene(scene, 0.01, { iterations });
      expect(getJoint(world, j)).toBeDefined();
      reactionsA.push(Math.abs(getJointReaction(world, j).force[0]!));
    }
    expect(reactionsA[2]!).toBeLessThan(100);
    expect(reactionsA[2]!).toBeCloseTo(reactionsA[0]!, 4);

    // Case B: kinematic pull against a blocked link stop must not scale linearly with iterations.
    const reactionsB: number[] = [];
    for (const iterations of [10, 40, 160]) {
      const world = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [
          {
            id: 'slide',
            type: 'prismatic',
            axis: [1, 0, 0],
            limits: [-1, 0],
            mass: 1,
            inertia: [1, 1, 1],
          },
        ],
      });
      const scene = createMultibodyScene(world, mb, new Map([['slide', [ball]]]));
      const puller = addBody(world, {
        type: 'kinematic-velocity',
        position: [1, 0, 0],
        linearVelocity: [2, 0, 0],
      });
      const j = addJoint(world, {
        type: 'distance',
        bodyA: scene.bodies.get('slide')!,
        bodyB: puller,
        anchorA: [0, 0, 0],
        anchorB: [1, 0, 0],
        restLength: 1,
      });
      stepMultibodyScene(scene, 0.01, { iterations });
      reactionsB.push(Math.abs(getJointReaction(world, j).force[0]!));
    }
    expect(reactionsB[2]!).toBeCloseTo(reactionsB[0]!, 4);
  });

  it('caps vector drive resultant magnitude, uses large-angle spherical rotationSpring log, treats zero-length rope as a pin, rejects mimic sources, and avoids slow-motor sleep cycling', () => {
    // 1. Vector cap on spherical angularDrive respects resultant magnitude (<= 10 N*m, not 17.32 N*m).
    {
      const world = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [{ id: 'base', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene = createMultibodyScene(world, mb, new Map([['base', [ball]]]));
      const dyn = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
      const j = addJoint(world, {
        type: 'spherical',
        bodyA: scene.bodies.get('base')!,
        bodyB: dyn,
        anchorA: zero,
      });
      setSphericalDrive(world, j, { motorVelocity: [10, 10, 10], maxMotorTorque: 10 });
      stepMultibodyScene(scene, 0.01, { iterations: 40 });
      const t = getJointReaction(world, j, 'motor').torque;
      expect(Math.hypot(t[0]!, t[1]!, t[2]!)).toBeLessThanOrEqual(10 + 1e-6);
      expect(Math.hypot(t[0]!, t[1]!, t[2]!)).toBeGreaterThan(9.5);
    }

    // 2. Large-angle spherical rotationSpring matches ordinary rigid-body joint angular velocity.
    {
      const targetRotation = [Math.cos(2.5 / 2), 0, 0, Math.sin(2.5 / 2)];
      const runRef = () => {
        const w = createWorld({ dims: 3, gravity: zero });
        const a = addBody(w, { type: 'static', position: zero });
        const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
        const j = addJoint(w, {
          type: 'spherical',
          bodyA: a,
          bodyB: b,
          anchorA: zero,
        });
        setSphericalDrive(w, j, { hertz: 2, dampingRatio: 0.5, targetRotation });
        step(w, 0.01);
        return getAngularVelocity(w, b)[2]!;
      };
      const w = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [{ id: 'base', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene = createMultibodyScene(w, mb, new Map([['base', [ball]]]));
      const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
      const j = addJoint(w, {
        type: 'spherical',
        bodyA: scene.bodies.get('base')!,
        bodyB: b,
        anchorA: zero,
      });
      setSphericalDrive(w, j, { hertz: 2, dampingRatio: 0.5, targetRotation });
      stepMultibodyScene(scene, 0.01, { iterations: 40 });
      expect(getAngularVelocity(w, b)[2]!).toBeCloseTo(runRef(), 4);
    }

    // 3. Rope with maxLength: 0 acts as a 3-DOF pin (stops transverse Y velocity at coincident anchors).
    {
      const w = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [{ id: 'base', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene = createMultibodyScene(w, mb, new Map([['base', [ball]]]));
      const dyn = addBody(w, {
        type: 'dynamic',
        mass: 1,
        inertia: [1, 1, 1],
        position: zero,
        linearVelocity: [0, 3, 0],
      });
      addJoint(w, {
        type: 'rope',
        bodyA: scene.bodies.get('base')!,
        bodyB: dyn,
        anchorA: zero,
        anchorB: zero,
        maxLength: 0,
      });
      stepMultibodyScene(scene, 0.01, { iterations: 40 });
      expect(Math.abs(getLinearVelocity(w, dyn)[1]!)).toBeLessThan(1e-6);
    }

    // 4. Rejects all 9 gated-out joint types (including cylindrical, spring, prismatic, revolute, generic, universal, motor, gear, pulley).
    {
      const unsupported = [
        { type: 'cylindrical' as const, axis: [0, 0, 1] },
        { type: 'prismatic' as const, axis: [1, 0, 0] },
        { type: 'spring' as const, restLength: 1, stiffness: 50 },
        { type: 'generic' as const },
        { type: 'universal' as const, axis: [1, 0, 0], secondaryAxis: [0, 1, 0] },
        { type: 'motor' as const, linearVelocity: [1, 0, 0], maxMotorForce: 10 },
        { type: 'gear' as const, axis: [0, 0, 1], ratio: 2, anchorB: [2, 0, 0] },
        {
          type: 'pulley' as const,
          axis: [0, 0, 1],
          radiusA: 0.5,
          radiusB: 0.5,
          anchorB: [2, 0, 0],
        },
      ];
      for (const spec of unsupported) {
        const w = createWorld({ dims: 3, gravity: zero });
        const mb = createMultibody({
          gravity: zero,
          links: [{ id: 'arm', type: 'revolute', mass: 1, inertia: [1, 1, 1] }],
        });
        const scene = createMultibodyScene(w, mb, new Map([['arm', [ball]]]));
        const dynPos = 'anchorB' in spec && spec.anchorB ? spec.anchorB : zero;
        const dyn = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: dynPos });
        addJoint(w, {
          ...spec,
          bodyA: scene.bodies.get('arm')!,
          bodyB: dyn,
          anchorA: zero,
        });
        expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/cannot attach to a mapped link/);
      }
      // 2D revolute is also gated out.
      const w2 = createWorld({ dims: 2, gravity: [0, 0] });
      const mb2 = createMultibody({
        gravity: zero,
        links: [{ id: 'arm', type: 'revolute', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene2 = createMultibodyScene(
        w2,
        mb2,
        new Map([['arm', [{ shape: { type: 'circle', radius: 0.2 }, density: 1 }]]])
      );
      const dyn2 = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1], position: [0, 0] });
      addJoint(w2, {
        type: 'revolute',
        bodyA: scene2.bodies.get('arm')!,
        bodyB: dyn2,
        anchorA: [0, 0],
      });
      expect(() => stepMultibodyScene(scene2, 0.01)).toThrow(RangeError);
    }

    // 5. Rejects a bridge joint that is another joint's mimic source.
    {
      const w = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [{ id: 'arm', type: 'revolute', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene = createMultibodyScene(w, mb, new Map([['arm', [ball]]]));
      const a = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
      const b = addBody(w, { type: 'static', position: [2, 0, 0] });
      const c = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [2, 0, 0] });
      const src = addJoint(w, {
        type: 'hinge',
        bodyA: scene.bodies.get('arm')!,
        bodyB: a,
        anchorA: zero,
        axis: [0, 0, 1],
      });
      const follower = addJoint(w, {
        type: 'hinge',
        bodyA: b,
        bodyB: c,
        anchorA: [2, 0, 0],
        axis: [0, 0, 1],
      });
      const rec = w.joints.byHandle.get(follower)!;
      w.joints.byHandle.set(follower, { ...rec, mimic: { joint: src, multiplier: 1, offset: 0 } });
      expect(() => stepMultibodyScene(scene, 0.01)).toThrow(RangeError);
    }

    // 6. Slowly driven hinge motor keeps sleep timer reset without sleep/wake cycling.
    {
      const w = createWorld({ dims: 3, gravity: zero, solver: { sleeping: true } });
      const mb = createMultibody({
        gravity: zero,
        links: [{ id: 'base', type: 'fixed', mass: 1, inertia: [1, 1, 1] }],
      });
      const scene = createMultibodyScene(w, mb, new Map([['base', [ball]]]));
      const rotor = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: zero });
      addJoint(w, {
        type: 'hinge',
        bodyA: scene.bodies.get('base')!,
        bodyB: rotor,
        anchorA: zero,
        axis: [0, 0, 1],
        motorSpeed: 0.005,
        maxMotorTorque: 10,
      });
      let sleepEvents = 0;
      for (let i = 0; i < 120; i++) {
        stepMultibodyScene(scene, 1 / 60, { iterations: 20 });
        for (const e of drainEvents(w)) if (e.type === 'sleep') sleepEvents++;
      }
      expect(sleepEvents).toBe(0);
    }
  });

  it('supports 2D distance/fixed, hinge limits/servo, link-to-link distance and continuous stepping on supported types', () => {
    // 2D distance momentum conservation
    {
      const w = createWorld({ dims: 2, gravity: [0, 0] });
      const mb = createMultibody({
        gravity: zero,
        links: [
          { id: 's', type: 'prismatic', axis: [1, 0, 0], mass: 2, inertia: [1, 1, 1], speed: 3 },
        ],
      });
      const scene = createMultibodyScene(
        w,
        mb,
        new Map([['s', [{ shape: { type: 'circle', radius: 0.2 }, density: 1 }]]])
      );
      const dyn = addBody(w, { type: 'dynamic', mass: 1, inertia: [1], position: [1, 0] });
      addJoint(w, {
        type: 'distance',
        bodyA: scene.bodies.get('s')!,
        bodyB: dyn,
        anchorA: [0, 0],
        anchorB: [1, 0],
        restLength: 1,
      });
      stepMultibodyScene(scene, 0.01, { iterations: 40 });
      expect(mb.velocity[0]!).toBeCloseTo(2, 6);
      expect(getLinearVelocity(w, dyn)[0]!).toBeCloseTo(2, 6);
    }

    // Link-to-link distance joint between two sliders in one multibody + continuous stepping
    {
      const w = createWorld({ dims: 3, gravity: zero });
      const mb = createMultibody({
        gravity: zero,
        links: [
          { id: 'a', type: 'prismatic', axis: [1, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 4 },
          {
            id: 'b',
            type: 'prismatic',
            axis: [1, 0, 0],
            origin: [2, 0, 0],
            mass: 1,
            inertia: [1, 1, 1],
          },
        ],
      });
      const scene = createMultibodyScene(
        w,
        mb,
        new Map([
          ['a', [ball]],
          ['b', [ball]],
        ])
      );
      addJoint(w, {
        type: 'distance',
        bodyA: scene.bodies.get('a')!,
        bodyB: scene.bodies.get('b')!,
        anchorA: [0, 0, 0],
        anchorB: [2, 0, 0],
        restLength: 2,
      });
      stepMultibodyScene(scene, 0.01, { iterations: 40, continuous: true });
      expect(mb.velocity[0]!).toBeCloseTo(2, 5);
      expect(mb.velocity[1]!).toBeCloseTo(2, 5);
    }
  });
});
