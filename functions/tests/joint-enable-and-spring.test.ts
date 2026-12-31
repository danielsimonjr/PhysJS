import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyTorque,
  checksum,
  createScenario,
  createWasmStepper,
  createWorld,
  getJoint,
  getJointCoordinate,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  isJointEnabled,
  isSleeping,
  restore,
  setJointEnabled,
  setJointSpring,
  sleepBody,
  snapshot,
  step,
  type JointHandle,
} from '../src/index';

const wasm = createWasmStepper();

describe('setJointEnabled and isJointEnabled', () => {
  for (const dims of [2, 3] as const) {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const ball =
      dims === 2
        ? ({ type: 'circle', radius: 0.5 } as const)
        : ({ type: 'sphere', radius: 0.5 } as const);

    it(`toggles a fixed joint and its body-body collision exclusion without recreating the handle (${dims}D)`, () => {
      const world = createWorld({ dims, gravity: v(0, 0) });
      const a = addBody(world, { type: 'dynamic', position: v(0, 0) });
      const b = addBody(world, {
        type: 'dynamic',
        position: v(1.5, 0),
        linearVelocity: v(-2, 0),
      });
      addCollider(world, a, { shape: ball, density: 1, restitution: 1 });
      addCollider(world, b, { shape: ball, density: 1, restitution: 1 });

      const joint = addJoint(world, {
        type: 'fixed',
        bodyA: a,
        bodyB: b,
        anchorA: v(0.75, 0),
        enabled: false,
      });
      expect(isJointEnabled(world, joint)).toBe(false);

      // Snapshot round-trip preserves disabled joint state.
      const copy = createWorld({ dims, gravity: v(0, 0) });
      restore(copy, snapshot(world));
      expect(isJointEnabled(copy, joint)).toBe(false);

      // While disabled, the fixed joint does not hold the bodies AND does not exclude collisions.
      for (let i = 0; i < 30; i++) step(world, 1 / 60);
      // After elastic head-on collision of equal masses, a moves left (~ -2 m/s) and b stops (~ 0 m/s).
      expect(getLinearVelocity(world, a)[0]!).toBeLessThan(-1.5);
      expect(Math.abs(getLinearVelocity(world, b)[0]!)).toBeLessThan(0.5);

      // Re-enabling wakes sleepers and re-engages the constraint with the same handle.
      sleepBody(world, a);
      sleepBody(world, b);
      setJointEnabled(world, joint, true);
      expect(isJointEnabled(world, joint)).toBe(true);
      expect(isSleeping(world, a)).toBe(false);
      expect(isSleeping(world, b)).toBe(false);
      expect(getJoint(world, joint)).toBeDefined();

      // Re-enabled fixed joint pulls both anchors back together.
      for (let i = 0; i < 30; i++) step(world, 1 / 60);
      const sep = Math.hypot(...getPosition(world, b).map((x, k) => x - getPosition(world, a)[k]!));
      expect(Math.abs(sep - 1.5)).toBeLessThan(0.1);
    });
  }

  it('pauses spring loads while disabled and validates arguments', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'static', position: [0, 0] });
    const b = addBody(world, { type: 'dynamic', mass: 1, position: [3, 0] });
    const spring = addJoint(world, {
      type: 'spring',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [3, 0],
      stiffness: 100,
      restLength: 1,
    });
    expect(isJointEnabled(world, spring)).toBe(true);
    setJointEnabled(world, spring, false);
    for (let i = 0; i < 10; i++) step(world, 1 / 60);
    expect(getPosition(world, b)[0]).toBeCloseTo(3, 12);

    setJointEnabled(world, spring, true);
    step(world, 1 / 60);
    expect(getPosition(world, b)[0]!).toBeLessThan(3);

    expect(() => isJointEnabled(world, 9999 as JointHandle)).toThrow();
    expect(() => setJointEnabled(world, 9999 as JointHandle, false)).toThrow();
    expect(() => setJointEnabled(world, spring, 'no' as never)).toThrow();
  });

  it('suspends mimic coupling when either the mimic follower or source joint is disabled', () => {
    const runCase = (disable?: 'follower' | 'source', multiplier = 1, offset = 0) => {
      const scene = createScenario({
        version: 1,
        world: { dims: 2, gravity: [0, 0] },
        assets: [
          { id: 'support', body: { type: 'static' } },
          { id: 'left', body: { type: 'dynamic', mass: 1, inertia: [1] } },
          { id: 'right', body: { type: 'dynamic', mass: 1, inertia: [3] } },
        ],
        instances: [
          { id: 'frame', asset: 'support' },
          { id: 'left', asset: 'left', position: [-2, 0] },
          { id: 'right', asset: 'right', position: [2, 0] },
        ],
        joints: [
          {
            id: 'l',
            type: 'revolute',
            bodyA: 'frame',
            bodyB: 'left',
            anchorA: [-2, 0],
            continuousAngle: true,
            mimic: { joint: 'r', multiplier, offset },
          },
          {
            id: 'r',
            type: 'revolute',
            bodyA: 'frame',
            bodyB: 'right',
            anchorA: [2, 0],
            continuousAngle: true,
          },
        ],
      });
      const { world } = scene;
      const rightBody = scene.bodies.get('right')!;
      const follower = scene.joints.get('l')!;
      const source = scene.joints.get('r')!;

      if (disable === 'follower') setJointEnabled(world, follower, false);
      if (disable === 'source') setJointEnabled(world, source, false);

      for (let i = 0; i < 30; i++) {
        applyTorque(world, rightBody, [5]);
        step(world, 1 / 60);
      }
      return {
        scene,
        follower,
        source,
        rightBody,
        rightAngle: getJointCoordinate(world, source).position,
        leftAngle: getJointCoordinate(world, follower).position,
        mimicTorque: getJointReaction(world, follower, 'mimic').torque[0]!,
      };
    };

    const bothEnabled = runCase();
    expect(bothEnabled.rightAngle).toBeGreaterThan(0.1);
    expect(bothEnabled.leftAngle).toBeCloseTo(bothEnabled.rightAngle, 6);

    const followerDisabled = runCase('follower');
    expect(isJointEnabled(followerDisabled.scene.world, followerDisabled.follower)).toBe(false);
    expect(followerDisabled.leftAngle).toBeCloseTo(0, 12);
    expect(followerDisabled.mimicTorque).toBe(0);
    expect(followerDisabled.rightAngle).toBeGreaterThan(bothEnabled.rightAngle);

    const sourceDisabled = runCase('source');
    expect(isJointEnabled(sourceDisabled.scene.world, sourceDisabled.source)).toBe(false);
    expect(sourceDisabled.leftAngle).toBeCloseTo(0, 12);
    expect(sourceDisabled.rightAngle).toBeCloseTo(followerDisabled.rightAngle, 12);

    // Re-enabling the follower re-engages the mimic coupling.
    setJointEnabled(followerDisabled.scene.world, followerDisabled.follower, true);
    for (let i = 0; i < 30; i++) step(followerDisabled.scene.world, 1 / 60);
    expect(
      getJointCoordinate(followerDisabled.scene.world, followerDisabled.follower).position
    ).toBeCloseTo(
      getJointCoordinate(followerDisabled.scene.world, followerDisabled.source).position,
      2
    );

    // Constant-target mimic (multiplier: 0) is also suspended when the follower is disabled.
    const constantDisabled = runCase('follower', 0, 0.5);
    expect(constantDisabled.leftAngle).toBeCloseTo(0, 12);
  });
});

describe('implicit and runtime-editable spring joints', () => {
  for (const dims of [2, 3] as const) {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);

    it(`remains unconditionally stable at extreme stiffness with springModel: force (${dims}D)`, () => {
      const run = (advance: typeof step) => {
        const world = createWorld({ dims, gravity: v(0, 0) });
        const a = addBody(world, { type: 'static', position: v(0, 0) });
        const b = addBody(world, { type: 'dynamic', mass: 1, position: v(3, 0) });
        const spring = addJoint(world, {
          type: 'spring',
          bodyA: a,
          bodyB: b,
          anchorA: v(0, 0),
          anchorB: v(3, 0),
          stiffness: 1e6,
          damping: 1e3,
          restLength: 1,
          springModel: 'force',
        });

        for (let i = 0; i < 120; i++) advance(world, 1 / 60);
        expect(Number.isFinite(getPosition(world, b)[0]!)).toBe(true);
        expect(getPosition(world, b)[0]!).toBeCloseTo(1, 2);

        // Retune restLength and stiffness live via setJointSpring.
        sleepBody(world, b);
        setJointSpring(world, spring, { restLength: 2, stiffness: 500, damping: 40 });
        expect(isSleeping(world, b)).toBe(false);
        for (let i = 0; i < 120; i++) advance(world, 1 / 60);
        expect(getPosition(world, b)[0]!).toBeCloseTo(2, 2);
        return checksum(world);
      };

      expect(run(wasm)).toBe(run(step));
    });
  }

  it('produces mass-independent motion with springModel: acceleration and reports reactions / breakForce', () => {
    const runMass = (mass: number) => {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      const a = addBody(world, { type: 'static', position: [0, 0] });
      const b = addBody(world, { type: 'dynamic', mass, position: [3, 0] });
      addJoint(world, {
        type: 'spring',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0],
        anchorB: [3, 0],
        stiffness: 100,
        damping: 10,
        restLength: 1,
        springModel: 'acceleration',
      });
      for (let i = 0; i < 30; i++) step(world, 1 / 60);
      return getPosition(world, b)[0]!;
    };
    const light = runMass(1);
    const heavy = runMass(10);
    expect(light).toBeLessThan(2);
    expect(Math.abs(light - heavy)).toBeLessThan(1e-11);

    // Reaction readback and breakForce on implicit spring.
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'static', position: [0, 0] });
    const b = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0] });
    const s = addJoint(world, {
      type: 'spring',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [2, 0],
      stiffness: 50,
      damping: 0,
      restLength: 1,
      springModel: 'force',
      breakForce: 100,
    });
    step(world, 1 / 60);
    const react = getJointReaction(world, s);
    const springReact = getJointReaction(world, s, 'spring');
    expect(react.force[0]!).toBeLessThan(-10);
    expect(springReact.force[0]!).toBeCloseTo(react.force[0]!, 10);
    expect(getJoint(world, s)).toBeDefined();

    // Raise stiffness via setJointSpring so reaction exceeds breakForce (100 N).
    setJointSpring(world, s, { stiffness: 1000 });
    step(world, 1 / 60);
    expect(getJoint(world, s)).toBeUndefined();
  });

  it('rejects invalid springModel and setJointSpring edits atomically', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'static', position: [0, 0] });
    const b = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0] });
    expect(() =>
      addJoint(world, {
        type: 'spring',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0],
        stiffness: 10,
        springModel: 'implicit' as never,
      })
    ).toThrow();
    const s = addJoint(world, {
      type: 'spring',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      stiffness: 10,
    });
    const before = checksum(world);
    expect(() => setJointSpring(world, s, { stiffness: -1 })).toThrow();
    expect(() => setJointSpring(world, s, { damping: -1 })).toThrow();
    expect(() => setJointSpring(world, s, { hertz: 5 })).toThrow();
    expect(() => setJointSpring(world, s, { springModel: 'bad' as never })).toThrow();
    expect(checksum(world)).toBe(before);
  });
});
