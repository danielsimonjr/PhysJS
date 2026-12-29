import { expect, it } from 'bun:test';
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import sample from '../../examples/generic-joint.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  drainEvents,
  addJoint,
  checksum,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getJoint,
  getJointAxisCoordinate,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  isSleeping,
  JointAxesMask as Mask,
  loadScenario,
  restore,
  restoreScenario,
  serializeScenario,
  setJointAxisLimits,
  setJointAxisMotor,
  setJointLockedAxes,
  setPosition,
  setRotation,
  sleepBody,
  snapshot,
  snapshotScenario,
  step,
  type JointAxis,
  type JointDescriptor,
} from '../src/index';

const origin = [0, 0, 0],
  dt = 1 / 120;
const axes = Object.keys(Mask) as JointAxis[];
function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
}
function pair(dims: 2 | 3 = 3) {
  const anchorA = origin.slice(0, dims);
  const world = createWorld({ dims, gravity: anchorA });
  const bodyA = addBody(world, { type: 'static' });
  const bodyB = addBody(world, {
    type: 'dynamic',
    mass: 2,
    inertia: dims === 2 ? [0.25] : [0.2, 0.2, 0.2],
  });
  return { world, bodyA, bodyB, anchorA };
}

it('locks exactly the selected axes for all spatial and planar masks', () => {
  for (const dims of [2, 3] as const)
    for (let mask = 0; mask < 64; mask++) {
      if (dims === 2 && mask & 28) continue;
      const o = origin.slice(0, dims);
      const world = createWorld({ dims, gravity: o });
      const a = addBody(world, { type: 'static' });
      const b = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        linearVelocity: [1, 2, 3].slice(0, dims),
        angularVelocity: dims === 2 ? [6] : [4, 5, 6],
      });
      addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: o, lockedAxes: mask });
      step(world, dt);
      const expected = axes.map((axis, i) => (mask & Mask[axis] ? 0 : i + 1));
      near(getLinearVelocity(world, b), expected.slice(0, dims));
      near(getAngularVelocity(world, b), expected.slice(dims === 2 ? 5 : 3));
    }
});

it('turns the joint frame with A, including when the input X direction is reversed', () => {
  const { world, ...desc } = pair();
  const j = addJoint(world, {
    ...desc,
    type: 'generic',
    axis: [-2, 0, 0],
    axisControls: {
      LinX: { motor: { speed: 1, maxEffort: 500 } },
      LinY: { motor: { speed: 2, maxEffort: 500 } },
    },
  });
  setRotation(world, desc.bodyA, quaternionFromAxisAngle([0, 0, 1], Math.PI / 2));
  step(world, dt);
  near(getLinearVelocity(world, desc.bodyB), [-2, -1, 0]);
  expect(getJointAxisCoordinate(world, j, 'LinY').speed).toBeCloseTo(2, 10);
});

it('uses an explicit frame Y and independent physical force and torque caps', () => {
  const { world, ...desc } = pair();
  const j = addJoint(world, {
    ...desc,
    type: 'generic',
    secondaryAxis: [0, 0, 2],
    axisControls: {
      LinY: { motor: { speed: 10, maxEffort: 5 } },
      LinZ: { motor: { speed: 10, maxEffort: 12 } },
      AngX: { motor: { speed: -10, maxEffort: 3 } },
    },
  });
  step(world, 0.1);
  near(getLinearVelocity(world, desc.bodyB), [0, -0.6, 0.25]);
  near(getAngularVelocity(world, desc.bodyB), [-1.5, 0, 0]);
  const reaction = getJointReaction(world, j, 'motor');
  near(reaction.force, [0, -12, 5]);
  near(reaction.torque, [-3, 0, 0]);
});

it('matches all six coordinate derivatives for tilted frames with offset anchors and moving parents', () => {
  const world = createWorld({ dims: 3, gravity: origin });
  const a = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 1, 1],
    linearVelocity: [0.6, 0.5, 0],
    angularVelocity: [0.3, -0.4, 0.5],
  });
  const b = addBody(world, {
    type: 'dynamic',
    mass: 2,
    inertia: [1, 1, 1],
    linearVelocity: [-0.7, 0, 0.2],
    angularVelocity: [0.6, 0.8, -1],
  });
  const j = addJoint(world, {
    type: 'generic',
    bodyA: a,
    bodyB: b,
    anchorA: [0.4, 0, 0],
    anchorB: [-0.2, 0.7, 0],
    axis: [2, 3, 4],
  });
  const qA = quaternionFromAxisAngle([0, 1, 0], 0.7),
    qB = quaternionFromAxisAngle([1, 0, 0], 1.4);
  const update = (t: number) => {
    for (const [body, q] of [
      [a, qA],
      [b, qB],
    ] as const) {
      const w = getAngularVelocity(world, body);
      const norm = Math.hypot(...w);
      setRotation(
        world,
        body,
        quaternionMultiply(
          quaternionFromAxisAngle(
            w.map((x) => x / norm),
            t * norm
          ),
          q
        )
      );
      setPosition(
        world,
        body,
        getLinearVelocity(world, body).map((x) => x * t)
      );
    }
    return axes.map((k) => getJointAxisCoordinate(world, j, k));
  };
  const h = 1e-5;
  const now = update(0),
    before = update(-h),
    after = update(h);
  near(
    now.map((c) => c.speed),
    after.map((c, i) => (c.position - before[i]!.position) / (2 * h)),
    8
  );
});

it('uses both masses and conserves angular momentum through an offset anchor', () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const bodyA = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
  const bodyB = addBody(world, { type: 'dynamic', mass: 2, inertia: [2], linearVelocity: [3, 0] });
  const j = addJoint(world, {
    type: 'generic',
    bodyA,
    bodyB,
    anchorA: [0, 1],
    lockedAxes: Mask.LinX,
  });
  step(world, dt);
  // Effective inverse mass 1 + 1/2 + 1 + 1/2 gives impulse -1 N s on B.
  near(getJointReaction(world, j).force, [-1 / dt, 0]);
  near(getLinearVelocity(world, bodyA), [1, 0]);
  near(getLinearVelocity(world, bodyB), [2.5, 0]);
  near(getAngularVelocity(world, bodyA), [-1]);
  near(getAngularVelocity(world, bodyB), [0.5]);
});

for (const dims of [2, 3] as const)
  it(`retunes ${dims}D spherical motors and angular stops with bounded torque`, () => {
    const { world, ...desc } = pair(dims);
    const j = addJoint(world, {
      ...desc,
      type: 'spherical',
      axisControls: { AngZ: { limits: [-0.2, 0.3], motor: { speed: 2, maxEffort: 10 } } },
    });
    for (let i = 0; i < 40; i++) step(world, dt);
    expect(getJointAxisCoordinate(world, j, 'AngZ').position).toBeCloseTo(0.3, 9);
    expect(getJointReaction(world, j, 'motor').torque.at(-1)).toBeCloseTo(10, 8);
    expect(getJointReaction(world, j).torque.at(-1)).toBeCloseTo(0, 8);
    sleepBody(world, desc.bodyB);
    setJointAxisMotor(world, j, 'AngZ', { speed: -4, maxEffort: 8 });
    expect(isSleeping(world, desc.bodyB)).toBe(false);
    for (let i = 0; i < 60; i++) step(world, dt);
    expect(getJointAxisCoordinate(world, j, 'AngZ').position).toBeCloseTo(-0.2, 9);
    setJointAxisLimits(world, j, 'AngZ');
    step(world, dt);
    expect(getJointAxisCoordinate(world, j, 'AngZ').speed).toBeLessThan(0);
    setJointAxisMotor(world, j, 'AngZ');
    expect(getJoint(world, j)?.axisControls).toBeUndefined();
  });

it('projects motor torque along the rotation log gradient and respects its cap', () => {
  const { world, ...desc } = pair();
  const j = addJoint(world, {
    ...desc,
    type: 'spherical',
    axisControls: { AngZ: { motor: { speed: 8, maxEffort: 2 } } },
  });
  setRotation(world, desc.bodyB, quaternionFromAxisAngle([1, 0, 0], Math.PI / 2));
  step(world, dt);
  near(getJointReaction(world, j, 'motor').torque, [0, -Math.SQRT2, Math.SQRT2]);
});

it('preserves independent limits when changing motor or mask and detaches array inputs', () => {
  const { world, ...desc } = pair(2);
  const limits = new Float64Array([-0.25, 0.3]);
  const j = addJoint(world, { ...desc, type: 'generic', axisControls: { LinX: { limits } } });
  limits.fill(0);
  setJointAxisMotor(world, j, 'LinX', { speed: 5, maxEffort: 20 });
  setJointLockedAxes(world, j, Mask.AngZ | Mask.LinY);
  for (let i = 0; i < 60; i++) step(world, dt);
  near(getPosition(world, desc.bodyB), [0.3, 0]);
  setJointAxisMotor(world, j, 'LinX');
  setJointAxisLimits(world, j, 'LinX');
  setJointLockedAxes(world, j, Mask.LinX);
  step(world, dt);
  expect(getPosition(world, desc.bodyB)[0]!).toBeLessThan(0.3);
});

it('supports named JSON and YAML scenarios, snapshots and repeatable live controls on both steppers', () => {
  const s = loadScenario(JSON.stringify(sample));
  const handle = s.joints.get('feed')!;
  const initial = checksum(s.world);
  expect(checksum(loadScenario(serializeScenario(s.scenario, 'yaml'), 'yaml').world)).toBe(initial);
  const saved = snapshot(s.world);
  let check = '';
  for (const advance of [step, createWasmStepper()]) {
    restore(s.world, saved);
    for (let i = 0; i < 120; i++) advance(s.world, dt);
    expect(getJointAxisCoordinate(s.world, handle, 'LinX').position).toBeCloseTo(0.25, 9);
    expect(getJointAxisCoordinate(s.world, handle, 'AngX').position).toBeCloseTo(
      0.7969043301775345,
      9
    );
    if (check) expect(checksum(s.world)).toBe(check);
    check = checksum(s.world);
  }
  setJointAxisMotor(s.world, handle, 'LinX', { speed: -1, maxEffort: 15 });
  setJointAxisLimits(s.world, handle, 'AngX', [-1, 0.5]);
  const copy = restoreScenario(snapshotScenario(s));
  expect(copy.joints.get('feed')).toBe(handle);
  for (let i = 0; i < 40; i++) {
    step(copy.world, dt);
    step(s.world, dt);
  }
  expect(checksum(s.world)).toBe(checksum(copy.world));
  expect(getJointAxisCoordinate(s.world, handle, 'LinX').position).toBeLessThan(0.1);
});

it('validates masks, per-axis settings and live changes before mutation', () => {
  const { world, ...desc } = pair(2);
  const j = addJoint(world, {
    ...desc,
    type: 'generic',
    axisControls: { LinX: { limits: [0, 1] } },
  });
  sleepBody(world, desc.bodyB);
  const saved = checksum(world);
  for (const patch of [
    { lockedAxes: -1 },
    { lockedAxes: 0.5 },
    { lockedAxes: Mask.LinZ },
    { lockedAxes: 2 ** 32 },
    { lockedAxes: null },
    { axis: [0, 0] },
    { secondaryAxis: [1, 0] },
    { axisControls: { LinZ: { limits: [-1, 1] } } },
    { axisControls: { z: {} } },
    { axisControls: { AngZ: { limits: [-Math.PI, 0] } } },
    { axisControls: { LinY: { motor: { speed: NaN, maxEffort: 1 } } } },
    { axisControls: { LinY: { motor: { target: 0, maxEffort: 1 } } } },
    { axisControls: { LinY: { motor: { speed: 2 } } } },
    { axisControls: { LinY: { motor: { speed: 0, damping: 0, maxEffort: 1 } } } },
    { axisControls: { LinY: { motor: { speed: 2, maxEffort: -1 } } } },
    { axisControls: { LinY: { motor: { speed: 2, maxEffort: 1, model: 'other' } } } },
    { axisControls: { LinY: { motor: { speed: 2, maxEffort: 1, extra: 0 } } } },
    { type: 'spherical', axisControls: { LinX: { limits: [0, 1] } } },
    { type: 'fixed', lockedAxes: 0 },
  ]) {
    expect(() =>
      addJoint(world, { type: 'generic', ...desc, ...patch } as JointDescriptor)
    ).toThrow();
    expect(checksum(world)).toBe(saved);
  }
  expect(() => setJointAxisLimits(world, j, 'LinY', [2, 1])).toThrow();
  expect(() => setJointAxisMotor(world, j, 'AngY', { speed: 3, maxEffort: 2 })).toThrow();
  expect(() => setJointLockedAxes(world, j, Mask.LinX)).toThrow();
  expect(() => getJointAxisCoordinate(world, j, 'LinZ')).toThrow();
  expect(checksum(world)).toBe(saved);
});

it('applies implicit gains to the relative speed of two finite masses', () => {
  for (const model of ['force', 'acceleration'] as const) {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const bodyA = addBody(world, { type: 'dynamic', mass: 2, inertia: [1] });
    const bodyB = addBody(world, { type: 'dynamic', mass: 4, inertia: [1] });
    const motor = { speed: 2, damping: 10, maxEffort: 500, model };
    const j = addJoint(world, {
      type: 'generic',
      bodyA,
      bodyB,
      anchorA: [0, 0],
      axisControls: { LinX: { motor } },
    });
    step(world, 0.1);
    const effectiveMass = 4 / 3;
    const gain = model === 'force' ? 1 : effectiveMass;
    const relative = (2 * gain) / (effectiveMass + gain);
    expect(getJointAxisCoordinate(world, j, 'LinX').speed).toBeCloseTo(relative, 10);
    near(getLinearVelocity(world, bodyA), [(-relative * 2) / 3, 0]);
    near(getLinearVelocity(world, bodyB), [relative / 3, 0]);
    near(getJointReaction(world, j, 'motor').force, [(relative * effectiveMass) / 0.1, 0]);
  }
});

it('transmits a capped generic drive through a rigid contact', () => {
  const { world, ...desc } = pair(2);
  const wall = addBody(world, { type: 'static', position: [1, 0] });
  const disk = {
    shape: { type: 'circle', radius: 0.5 },
    friction: 0,
    density: 1,
    contributesMass: false,
    contactForceThreshold: 0,
  } as const;
  addCollider(world, desc.bodyB, disk);
  addCollider(world, wall, disk);
  const j = addJoint(world, {
    ...desc,
    type: 'generic',
    lockedAxes: 34,
    axisControls: { LinX: { motor: { speed: 2, maxEffort: 8 } } },
  });
  step(world, dt);
  near(getJointReaction(world, j, 'motor').force, [8, 0]);
  near(getLinearVelocity(world, desc.bodyB), [0, 0]);
  const forces = drainEvents(world).filter((e) => e.type === 'contactForce');
  expect(forces).toHaveLength(1);
  expect(forces[0]!.totalForceMagnitude).toBeCloseTo(8, 9);
});

it('simultaneously steers all three spherical axes and holds an angular stop', () => {
  const { world, ...desc } = pair();
  const motor = (target: number) => ({
    target,
    stiffness: 144,
    damping: 24,
    model: 'acceleration' as const,
    maxEffort: 50,
  });
  const j = addJoint(world, {
    ...desc,
    type: 'spherical',
    axisControls: {
      AngX: { motor: motor(0.4) },
      AngY: { motor: motor(0.5), limits: [-0.1, 0.3] },
      AngZ: { motor: motor(-0.3) },
    },
  });
  for (let i = 0; i < 240; i++) step(world, dt);
  near(
    (['AngX', 'AngY', 'AngZ'] as const).map((k) => getJointAxisCoordinate(world, j, k).position),
    [0.4, 0.3, -0.3],
    6
  );
});

it('uses the same angular coordinate for both signs of a half-turn quaternion', () => {
  const { world, ...desc } = pair();
  const j = addJoint(world, { ...desc, type: 'generic' });
  for (const sign of [1, -1]) {
    setRotation(world, desc.bodyB, [0, sign, 0, 0]);
    expect(getJointAxisCoordinate(world, j, 'AngX').position).toBeCloseTo(Math.PI, 12);
  }
});
