import { expect, it } from 'bun:test';
import sample from '../../examples/articulation-travel.json' with { type: 'json' };
import {
  checksum,
  createWorld,
  createMultibody,
  createMultibodyScene,
  createMultibodySceneJoint,
  stepMultibodyScenes,
  multibodySceneJointState,
  setMultibodySceneJointDrive,
  type MultibodyBase,
  type MultibodyLink,
  type MultibodyScene,
} from '../src/index';

const gravity = [0, 0, 0];
const primary = { id: 'x', mass: 1, inertia: [1, 1, 1] };
const joint = { id: 'joint', linkA: 'x', linkB: 'x' };
const hinge = { ...joint, type: 'revolute' } as const;
const rope = { ...joint, type: 'rope', length: 1 } as const;
const drive = { target: 1, stiffness: 100, damping: 10, maxEffort: 2 };
const world3 = () => createWorld({ dims: 3, gravity });
type World = MultibodyScene['world'];

function floating(world: World, base: Partial<MultibodyBase> = {}) {
  return createMultibodyScene(
    world,
    createMultibody({ gravity, links: [], floatingBase: { ...primary, ...base } }),
    new Map()
  );
}

function mechanism(world: World, link: Partial<MultibodyLink> = {}, collides = false) {
  const shape = world.dims === 2 ? 'circle' : 'sphere';
  const body = createMultibody({
    gravity,
    links: [{ ...primary, type: 'prismatic', ...(link.type ? {} : { axis: [1, 0, 0] }), ...link }],
  });
  return createMultibodyScene(
    world,
    body,
    collides
      ? new Map([
          ['x', [{ shape: { type: shape, radius: 0.5 }, density: 1, friction: 0, restitution: 1 }]],
        ])
      : new Map()
  );
}

function near(a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]!).toBeCloseTo(b[i]!, digits);
}

it('locks relative orientation while conserving angular momentum and allowing translation', () => {
  const w = world3();
  const a = floating(w, {
    inertia: [2, 2, 2],
    angularVelocity: [0, 0, 3],
    linearVelocity: [3, 0, 0],
  });
  const b = floating(w, { rotation: [Math.SQRT1_2, Math.SQRT1_2, 0, 0] });
  const j = createMultibodySceneJoint(a, b, { ...joint, type: 'angular' });
  stepMultibodyScenes([b, a], 0.01, { joints: [j] });
  near(a.multibody.velocity, [3, 0, 0, 0, 0, 2]);
  near(b.multibody.velocity, [0, 0, 0, 0, 0, 2]);
  const s = multibodySceneJointState(j);
  near(s.angularImpulse, [0, 0, 2]);
  near(s.torque, [0, 0, 200]);
  near(s.impulse, [0, 0, 0]);
  near([s.angularError, s.angularSpeed, s.error, s.speed], [0, 0, 0, 0]);
});

it('stabilizes signed quaternion and anchor errors on a fixed joint', () => {
  for (const sign of [1, -1]) {
    const w = world3(),
      a = mechanism(w, { type: 'fixed' });
    const b = floating(w, {
      position: [0, 0, 1],
      rotation: [sign * Math.cos(0.2), 0, sign * Math.sin(0.2), 0],
    });
    const j = createMultibodySceneJoint(a, b, {
      ...joint,
      type: 'fixed',
      referenceRotation: [1, 0, 0, 0],
      stabilization: 0.5,
    });
    stepMultibodyScenes([a, b], 0.1, { joints: [j] });
    const state = multibodySceneJointState(j);
    near([state.error, state.angularError], [0.5, 0.2]);
    near(state.angularImpulse, [0, -2, 0]);
    near(state.impulse, [0, 0, -5]);
  }
});

it('enforces the two angular rows of a hinge and bounds twist in the rotated frame', () => {
  for (const sign of [1, -1]) {
    const w = world3();
    const a = mechanism(w, { type: 'fixed', rotation: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] });
    const b = floating(w, { angularVelocity: [sign * 4, -1, 2], linearVelocity: [1, 1, 0] });
    const j = createMultibodySceneJoint(a, b, { ...hinge, limits: [-0.1, 0.1] });
    stepMultibodyScenes([a, b], 0.05, { joints: [j] });
    const state = multibodySceneJointState(j);
    near(b.multibody.velocity, [0, 0, 0, sign * 2, 0, 0]);
    near(state.angularImpulse, [-sign * 2, 1, -2]);
    near(
      [state.angularError, state.coordinate!, state.rate!, state.limitImpulse],
      [0, sign * 0.1, sign * 2, -sign * 2]
    );
    stepMultibodyScenes([a, b], 0.05, { joints: [j] });
    near(b.multibody.velocity, [0, 0, 0, 0, 0, 0]);
  }
});

it('balances a hinge actuator against a local spherical twist stop, then reverses it', () => {
  const w = world3(),
    a = mechanism(w, { type: 'fixed' });
  const b = mechanism(w, { type: 'spherical', axis: [0, 0, 1], twistLimits: [-0.2, 0] });
  const j = createMultibodySceneJoint(a, b, { ...hinge, drive });
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  const s = multibodySceneJointState(j);
  near([s.driveEffort, s.limitImpulse, s.rate!], [2, 0, 0]);
  near(s.angularImpulse, [0, 0, 0.2]);
  near(b.multibody.limitImpulse, [0, 0, -0.2]);
  setMultibodySceneJointDrive(j, { ...drive, target: -1 });
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  near(b.multibody.velocity, [0, 0, -0.2]);
  setMultibodySceneJointDrive(j);
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  near(
    [multibodySceneJointState(j).driveEffort, multibodySceneJointState(j).coordinate!],
    [0, -0.04]
  );
});

it('drives the example rail to the end stop without injecting centre of mass motion', () => {
  const w = createWorld({ ...sample.world, dims: 3 });
  const a = createMultibodyScene(w, createMultibody(sample.a), new Map());
  const b = createMultibodyScene(w, createMultibody(sample.b), new Map());
  const j = createMultibodySceneJoint(a, b, { ...sample.joint, type: 'prismatic' });
  for (let i = 0; i < sample.steps; i++) stepMultibodyScenes([a, b], sample.dt, { joints: [j] });
  const s = multibodySceneJointState(j);
  near(
    [s.coordinate!, s.rate!, s.limitError, s.driveEffort, s.limitImpulse],
    [1.1, 0, 0, 10, -0.1]
  );
  near(s.force, [0, 0, 0]);
  near(a.multibody.position.slice(0, 3), [-0.05, 0, 0]);
  near(b.multibody.position.slice(0, 3), [1.05, 0, 0]);
});

it('transmits tension at the predicted rope length and releases when shortening', () => {
  const w = world3();
  const a = mechanism(w, { mass: 2 }),
    b = mechanism(w, { origin: [0.8, 0, 0], speed: 3 });
  const j = createMultibodySceneJoint(a, b, rope);
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  let s = multibodySceneJointState(j);
  near([s.coordinate!, s.rate!, s.limitImpulse, s.error], [1, 2, -2 / 3, 0]);
  near(s.impulse, [-2 / 3, 0, 0]);
  near([a.multibody.velocity[0]!, b.multibody.velocity[0]!], [1 / 3, 7 / 3]);
  stepMultibodyScenes([a, { ...b, efforts: [-30] }], 0.1, { joints: [j] });
  s = multibodySceneJointState(j);
  near([s.coordinate!, s.rate!, s.limitImpulse, s.error], [0.9, -1, 0, 0]);
  near(s.impulse, [0, 0, 0]);
});

it('includes tension activated by an elastic impact in the first contact sweep', () => {
  const w = world3();
  const a = mechanism(w),
    b = mechanism(w, { origin: [1, 0, 0] }, true);
  const striker = mechanism(w, { speed: 2, mass: 2 }, true);
  const j = createMultibodySceneJoint(a, b, rope);
  const hits = stepMultibodyScenes([a, b, striker], 0.01, { joints: [j], iterations: 1 });
  expect(hits).toHaveLength(1);
  near(
    [a.multibody.velocity[0]!, b.multibody.velocity[0]!, striker.multibody.velocity[0]!],
    [2, 2, 0],
    7
  );
  near(multibodySceneJointState(j).impulse, [-2, 0, 0], 7);
});

it('rolls back actuator and angular reactions with the world on late failure', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const a = mechanism(w, { type: 'fixed' }),
    b = mechanism(w, { type: 'revolute' });
  const j = createMultibodySceneJoint(a, b, { ...hinge, drive });
  stepMultibodyScenes([a, b], 0.01, { joints: [j] });
  const bad = mechanism(w, { axis: [0, 0, 1], speed: 1 }, true);
  setMultibodySceneJointDrive(j, { ...drive, target: -1 });
  const before = checksum(w),
    s = multibodySceneJointState(j);
  expect(() => stepMultibodyScenes([a, b, bad], 0.01, { joints: [j] })).toThrow(/XY/);
  expect(checksum(w)).toBe(before);
  expect(multibodySceneJointState(j)).toEqual(s);
  expect(b.multibody.time).toBe(0.01);
});

it('rejects invalid axes, ranges, drive types and rotations before changing state', () => {
  const w = world3(),
    a = floating(w),
    b = floating(w);
  for (const edit of [
    { axis: [0, 0, 0] },
    { limits: [0, Math.PI] },
    { limits: [1, 0] },
    { referenceRotation: [0, 0, 0, 0] },
    { drive: { ...drive, maxEffort: -1 } },
  ])
    expect(() => createMultibodySceneJoint(a, b, { ...hinge, ...edit })).toThrow();
  expect(() => createMultibodySceneJoint(a, b, { ...rope, axis: [0, 0, 1] })).toThrow();
  expect(() => createMultibodySceneJoint(a, b, { ...rope, drive })).toThrow();
  expect(() => createMultibodySceneJoint(a, b, { ...rope, length: 0 })).toThrow();
  const j = createMultibodySceneJoint(a, b, rope);
  expect(() => setMultibodySceneJointDrive(j, drive)).toThrow();
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  near(multibodySceneJointState(j).impulse, [0, 0, 0]);
});

it('balances rail moment arms and tracks Chrono prismatic motion under a transverse load', () => {
  // Independently measured ChLinkLockPrismatic, Chrono 10.0 NSC at 240 Hz.
  // Columns are xB, yB, omegaB.z at 0.5 and 1 second.
  const samples = [
    [0.999993349796659, 0.30013295954158586, 0.1996030924368777],
    [0.9998943558891293, 0.6010555805329684, 0.19840263122146562],
  ];
  function run(hz: number) {
    const w = world3(),
      a = floating(w),
      b = floating(w, { position: [1, 0, 0], linearVelocity: [0, 1, 0] });
    const j = createMultibodySceneJoint(a, b, { ...joint, type: 'prismatic' });
    let peak = 0;
    for (let i = 1; i <= hz; i++) {
      stepMultibodyScenes([a, b], 1 / hz, { joints: [j] });
      const s = multibodySceneJointState(j);
      peak = Math.max(peak, s.error);
      if (i === 1) {
        near(s.impulse, [0, -0.4, 0]);
        near(s.angularImpulse, [0, 0, 0.2]);
        near(a.multibody.velocity, [0, 0.4, 0, 0, 0, 0.2]);
        near(b.multibody.velocity, [0, 0.6, 0, 0, 0, 0.2]);
      }
      if (hz === 240 && i % 120 === 0) {
        const p = b.multibody.position;
        near([p[0]!, p[1]!, b.multibody.velocity[5]!], samples[i / 120 - 1]!, 6);
      }
    }
    return peak;
  }
  const coarse = run(120),
    fine = run(240);
  expect(fine).toBeLessThan(5.5e-7);
  expect(coarse).toBeGreaterThan(3.8 * fine);
});

it('releases a looser local stop when a parallel scene stop becomes active', () => {
  const w = world3(),
    a = mechanism(w, { type: 'fixed' }),
    b = mechanism(w, { speed: 5, limits: [-1, 0.3] });
  const j = createMultibodySceneJoint(a, b, { ...joint, type: 'prismatic', limits: [-1, 0.1] });
  stepMultibodyScenes([a, b], 0.1, { joints: [j] });
  const s = multibodySceneJointState(j);
  near([s.coordinate!, s.rate!, s.limitImpulse], [0.1, 1, -4]);
  near(b.multibody.limitImpulse, [0]);
});

it('transmits off-centre impact torque through an angular connector in one contact sweep', () => {
  const w = world3();
  const a = mechanism(w, { type: 'revolute' });
  const b = mechanism(w, { type: 'revolute', center: [0, -1, 0] }, true);
  const striker = mechanism(w, { origin: [-1, -1, 0], mass: 3, speed: 2 }, true);
  const j = createMultibodySceneJoint(a, b, { ...joint, type: 'angular' });
  // Inertia about the common axis is 1 + (1 + 1*1^2). The contact
  // therefore sees the same 3 kg as the striker at this 1 m arm.
  const hits = stepMultibodyScenes([a, b, striker], 0.001, { joints: [j], iterations: 1 });
  expect(hits).toHaveLength(1);
  near(
    [a.multibody.velocity[0]!, b.multibody.velocity[0]!, striker.multibody.velocity[0]!],
    [2, 2, 0],
    7
  );
  near(multibodySceneJointState(j).angularImpulse, [0, 0, -2], 7);
});
