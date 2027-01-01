import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyAngularImpulse,
  applyForceAtPoint,
  applyImpulse,
  applyTorque,
  checksum,
  coupleFluid,
  createFluid,
  createMultibody,
  createMultibodyScene,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getAxisLocks,
  getLinearVelocity,
  getPosition,
  getRotation,
  isSleeping,
  loadScenario,
  moveCharacter,
  restoreScenario,
  serializeScenario,
  setAngularVelocity,
  setAxisLocks,
  setBodyType,
  setKinematicTarget,
  setLinearVelocity,
  sleepBody,
  snapshotScenario,
  solveCharacterCollisionImpulses,
  step,
  stepContinuous,
  stepMultibodyScene,
  type AxisLocks,
  type Scenario,
} from '../src/index';

const gravity = [0, 0, 0];
const c = Math.cos(Math.PI / 8),
  s = Math.sin(Math.PI / 8);
const rz = [c, 0, 0, s];
const yLocked = [false, true, false];
const sphere = { type: 'sphere', radius: 0.5 } as const;
const smallBall = {
  shape: sphere,
  density: 1,
  friction: 0,
  restitution: 0,
  contributesMass: false,
};

function close(actual: number[], expected: number[], digits = 10) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((v, k) => expect(actual[k]).toBeCloseTo(v, digits));
}

it('matches a tilted Rapier cuboid with a blocked world Y torque', () => {
  const w = createWorld({ dims: 3, gravity });
  const b = addBody(w, { type: 'dynamic', rotation: rz });
  addCollider(w, b, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 / 48 });
  setAxisLocks(w, b, { rotation: yLocked });
  applyAngularImpulse(w, b, [0, 1000, 0]);
  expect(getAngularVelocity(w, b)).toEqual([0, 0, 0]);
  applyAngularImpulse(w, b, [2, 1000, 3]);
  // Rapier 3D 0.21.0, cuboid(1,2,3), density 1/48, Rz(pi/4),
  // setEnabledRotations(true,false,true,true), applyTorqueImpulse({x:2,y:1000,z:3},true).
  close(getAngularVelocity(w, b), [0.5307692289352417, 0, 1.7999999523162842], 6);
  // Independent principal moments 13/3, 10/3 and 5/3. The projected
  // inverse tensor keeps half the sum of the first two reciprocals on X.
  close(getAngularVelocity(w, b), [3 / 13 + 3 / 10, 0, 9 / 5]);
  setAxisLocks(w, b, { rotation: false });
  applyAngularImpulse(w, b, [0, 2, 0]);
  close(getAngularVelocity(w, b), [6 / 13, 3 / 13 + 3 / 10, 9 / 5]);
});

it('projects setters and off-center impulses immediately, copies both masks and wakes on change', () => {
  const w = createWorld({ dims: 3, gravity });
  const b = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 2, 4] });
  sleepBody(w, b);
  const flags = [true, false, true];
  setAxisLocks(w, b, { translation: flags, rotation: flags });
  expect(isSleeping(w, b)).toBe(false);
  flags.fill(false);
  const copy = getAxisLocks(w, b);
  (copy.rotation as boolean[]).fill(false);
  (copy.translation as boolean[]).fill(false);
  setLinearVelocity(w, b, [1, 2, 3]);
  setAngularVelocity(w, b, [4, 5, 6]);
  expect(getLinearVelocity(w, b)).toEqual([0, 2, 0]);
  expect(getAngularVelocity(w, b)).toEqual([0, 5, 0]);
  applyImpulse(w, b, [2, 4, 1], [0, 1, 2]);
  expect(getLinearVelocity(w, b)).toEqual([0, 4, 0]);
  expect(getAngularVelocity(w, b)).toEqual([0, 7, 0]);
  setAxisLocks(w, b, { rotation: [true, true, true] });
  expect(getAngularVelocity(w, b)).toEqual([0, 0, 0]);
  expect(getAxisLocks(w, b)).toEqual({ translation: [false, false, false], rotation: true });
  setAxisLocks(w, b, { rotation: [false, false, false] });
  expect(w.locks?.has(b)).toBe(false);
  setAxisLocks(w, b, { rotation: yLocked });
  setBodyType(w, b, 'static');
  expect(getAxisLocks(w, b).rotation).toBe(false);
  expect(() => setAxisLocks(w, b, { rotation: yLocked })).toThrow(/dynamic/);
});

it('rejects invalid axes atomically and accepts one planar Z flag', () => {
  const w = createWorld({ dims: 3, gravity });
  const b = addBody(w, { type: 'dynamic', mass: 1 });
  setAxisLocks(w, b, { rotation: yLocked });
  sleepBody(w, b);
  const before = checksum(w);
  for (const input of [
    { rotation: [true] },
    { rotation: [true, true, 0] },
    { rotation: null },
    { rotation: new Array(3) },
    { translation: [false] },
    { rotate: true },
  ]) {
    expect(() => setAxisLocks(w, b, input as AxisLocks)).toThrow();
    expect(checksum(w)).toBe(before);
  }
  const plane = createWorld({ dims: 2 });
  const disk = addBody(plane, { type: 'dynamic', mass: 1, inertia: [2], angularVelocity: [5] });
  setAxisLocks(plane, disk, { rotation: [true] });
  expect(getAngularVelocity(plane, disk)).toEqual([0]);
  expect(() => setAxisLocks(plane, disk, { rotation: yLocked })).toThrow();
  setAxisLocks(plane, disk, { rotation: [false] });
  applyAngularImpulse(plane, disk, [4]);
  expect(getAngularVelocity(plane, disk)).toEqual([2]);
});

it('projects applied torques before implicit damping and preserves the solved spin through integration', () => {
  for (const advance of [step, createWasmStepper()]) {
    for (const integrator of ['semi-implicit-euler', 'angular-momentum'] as const) {
      const w = createWorld({ dims: 3, gravity, integrator });
      const b = addBody(w, {
        type: 'dynamic',
        mass: 1,
        inertia: [1, 2, 4],
        rotation: rz,
        angularDamping: 2,
        angularVelocity: [1, 2, 3],
      });
      setAxisLocks(w, b, { rotation: yLocked });
      applyTorque(w, b, [4, 1000, 4]);
      applyForceAtPoint(w, b, [0, 4, 0], [1, 0, 0]);
      advance(w, 0.5);
      // alpha = [(.5 + .25)*4, 0, 8/4], damping factor = .5.
      close(getAngularVelocity(w, b), [1.25, 0, 2]);
      advance(w, 0.5);
      close(getAngularVelocity(w, b), [0.625, 0, 1]);
    }
  }
});

it('integrates free components without a gyroscopic turn out of the allowed subspace', () => {
  const w = createWorld({ dims: 3, gravity, integrator: 'angular-momentum' });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 2, 3],
    angularVelocity: [3, 4, 5],
  });
  setAxisLocks(w, b, { rotation: [false, false, true] });
  step(w, 0.4);
  close(getRotation(w, b), [Math.cos(1), 0.6 * Math.sin(1), 0.8 * Math.sin(1), 0]);
  close(getAngularVelocity(w, b), [3, 4, 0]);
  setAxisLocks(w, b, {});
  step(w, 0.01);
  expect(Math.abs(getAngularVelocity(w, b)[2]!)).toBeGreaterThan(1e-3);
});

it('sweeps a complete constrained revolution about a non-principal axis', () => {
  const w = createWorld({ dims: 3, gravity, integrator: 'angular-momentum' });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 2, 3],
    rotation: [c, 0, s, 0],
    angularVelocity: [0, 0, 2 * Math.PI],
  });
  const ball = { ...smallBall, shape: { type: 'sphere', radius: 0.1 } as const };
  addCollider(w, b, { ...ball, offset: [0, 1, 0] });
  setAxisLocks(w, b, { translation: [true, true, true], rotation: [true, true, false] });
  const pin = addBody(w, { type: 'static', position: [-1, 0, 0] });
  addCollider(w, pin, ball);
  expect(stepContinuous(w, 1)).toBe(2);
  close(getAngularVelocity(w, b), [0, 0, 0], 5);
  // The two centers are 0.2 apart at the first impact.
  const half = Math.PI / 4 - Math.asin(0.1);
  close(
    getRotation(w, b),
    [c * Math.cos(half), -s * Math.sin(half), s * Math.cos(half), c * Math.sin(half)],
    5
  );
});

it('uses projected effective mass for oblique contact with a tilted body in a single sweep', () => {
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 1 } });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 2,
    inertia: [2, 3, 4],
    rotation: [c, 0, s, 0],
    position: [0, 0.5, 0],
    linearVelocity: [0, -3, 0],
  });
  addCollider(w, b, { ...smallBall, offset: [0, 0, Math.SQRT2] });
  setAxisLocks(w, b, { rotation: [true, false, false] });
  const floor = addBody(w, { type: 'static', position: [0, -1, 0] });
  addCollider(w, floor, {
    density: 1,
    shape: { type: 'box', halfExtents: [5, 1, 5] },
    friction: 0,
  });
  const impulses: number[] = [];
  step(w, 0.01, { postSolve: (p) => impulses.push(p.normalImpulse) });
  // r cross n = [-1,0,1]. Only Z responds, with inverse inertia (1/2 + 1/4)/2.
  close(impulses, [3 / (1 / 2 + 3 / 8)]);
  close(getLinearVelocity(w, b), [0, -9 / 7, 0]);
  close(getAngularVelocity(w, b), [0, 0, 9 / 7]);
});

it('removes stale warm-start impulses after locking the last responsive axis', () => {
  const w = createWorld({ dims: 3, gravity });
  const b = addBody(w, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 1, 1],
    angularVelocity: [0, 0, -3],
  });
  addCollider(w, b, { ...smallBall, offset: [1, 0, 0] });
  const pin = addBody(w, { type: 'static', position: [1, -1, 0] });
  addCollider(w, pin, smallBall);
  const translation = [true, true, true];
  setAxisLocks(w, b, { translation, rotation: yLocked });
  const impulses: number[] = [];
  const postSolve = ({ normalImpulse }: { normalImpulse: number }) => impulses.push(normalImpulse);
  step(w, 0.01, { postSolve });
  setAxisLocks(w, b, { translation, rotation: [false, false, true] });
  step(w, 0.01, { postSolve });
  close(impulses, [3, 0]);
});

it('uses one directional response for joint anchors, characters, particles and articulated links', () => {
  for (const mode of ['joint', 'character', 'fluid', 'link']) {
    const w = createWorld({ dims: 3, gravity });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertia: [2, 3, 4],
      position: [1, -0.5, -0.5],
    });
    addCollider(w, b, { ...smallBall, offset: [0, 0.5, 0.5] });
    setAxisLocks(w, b, { rotation: yLocked });
    // The X impulse has a half-metre arm in Y and Z. Only rotation
    // about Z contributes, so the body's inverse point mass is 9/16.
    const j = 3 / ((mode === 'joint' ? 0 : 1) + 9 / 16);
    if (mode === 'joint') {
      const anchor = addBody(w, { type: 'static' });
      addJoint(w, {
        type: 'distance',
        bodyA: anchor,
        bodyB: b,
        anchorA: [0, 0, 0],
        anchorB: [1, 0, 0],
      });
      setLinearVelocity(w, b, [-3, 0, 0]);
      step(w, 0.01);
    } else if (mode === 'character') {
      const move = moveCharacter(w, { type: 'sphere', radius: 0.1 }, [0, 0, 0], [1, 0, 0]);
      close(solveCharacterCollisionImpulses(w, move, [3, 0, 0], 1), [3 - j, 0, 0]);
    } else if (mode === 'fluid') {
      const fluid = createFluid({
        positions: [[0.45, 0, 0]],
        velocities: [[3, 0, 0]],
        radius: 0.2,
        particleMass: 1,
        restDensity: 1000,
        stiffness: 1,
      });
      expect(coupleFluid(w, fluid, 0.1)).toBe(1);
      expect(fluid.velocity[0]).toBeCloseTo(3 - j, 10);
    } else {
      const m = createMultibody({
        gravity,
        links: [
          {
            id: 'piston',
            type: 'prismatic',
            axis: [1, 0, 0],
            mass: 1,
            inertia: [1, 1, 1],
            speed: 3,
          },
        ],
      });
      const scene = createMultibodyScene(w, m, new Map([['piston', [smallBall]]]));
      const result = stepMultibodyScene(scene, 0.01);
      expect(result[0]?.normalImpulse).toBeCloseTo(j, 10);
      expect(m.velocity[0]).toBeCloseTo(3 - j, 10);
    }
    close(getLinearVelocity(w, b), [(mode === 'joint' ? -3 : 0) + j / 2, 0, 0]);
    close(getAngularVelocity(w, b), [0, 0, -j / 8]);
  }
});

it('inherits or replaces scenario locks and replays later changes exactly', () => {
  const initial: Scenario = {
    version: 1,
    world: { dims: 3, gravity },
    assets: [
      {
        id: 'rotor',
        body: { type: 'dynamic', mass: 2, inertia: [1, 2, 3], angularVelocity: [1, 2, 3] },
        axisLocks: { rotation: yLocked },
      },
    ],
    instances: [
      { id: 'a', asset: 'rotor' },
      { id: 'b', asset: 'rotor', axisLocks: { rotation: [true, false, true] } },
      { id: 'c', asset: 'rotor', axisLocks: {} },
    ],
  };
  for (const format of ['json', 'yaml'] as const) {
    const scene = loadScenario(serializeScenario(initial, format), format);
    const { world: w, bodies } = scene;
    const a = bodies.get('a')!;
    expect(getAngularVelocity(w, a)).toEqual([1, 0, 3]);
    expect(getAngularVelocity(w, bodies.get('b')!)).toEqual([0, 2, 0]);
    expect(getAngularVelocity(w, bodies.get('c')!)).toEqual([1, 2, 3]);
    setAxisLocks(w, a, { translation: [false, true, true], rotation: [false, false, true] });
    applyTorque(w, a, [2, -4, 6]);
    const copy = restoreScenario(snapshotScenario(scene));
    expect(checksum(copy.world)).toEqual(checksum(w));
    step(copy.world, 0.02);
    step(w, 0.02);
    expect(checksum(copy.world)).toEqual(checksum(w));
    expect(getAngularVelocity(w, a)[2]).toBe(0);
  }
  expect(() =>
    serializeScenario({
      ...initial,
      instances: [],
      assets: [{ ...initial.assets[0]!, axisLocks: { rotation: [false] } }],
    })
  ).toThrow();
});

it('preserves motion locks across setBodyType with preserveLocks and allows prescribed locks when opted in', () => {
  const w = createWorld({ dims: 3, gravity });
  const b = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
  addCollider(w, b, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  setAxisLocks(w, b, { translation: [true, false, false], rotation: yLocked });

  // Preserving locks across dynamic -> static -> dynamic keeps locks active immediately.
  setBodyType(w, b, 'static', { preserveLocks: true });
  expect(getAxisLocks(w, b)).toEqual({ translation: [true, false, false], rotation: yLocked });
  setBodyType(w, b, 'kinematic-velocity', { preserveLocks: true });
  setLinearVelocity(w, b, [5, 2, 0]);
  setAngularVelocity(w, b, [1, 4, 2]);
  setBodyType(w, b, 'dynamic', { preserveLocks: true });
  expect(getAxisLocks(w, b)).toEqual({ translation: [true, false, false], rotation: yLocked });
  expect(getLinearVelocity(w, b)).toEqual([0, 2, 0]);
  expect(getAngularVelocity(w, b)).toEqual([1, 0, 2]);

  // Setting locks directly on a prescribed body requires allowPrescribed: true.
  const s = addBody(w, { type: 'static' });
  addCollider(w, s, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  expect(() => setAxisLocks(w, s, { rotation: yLocked })).toThrow(/dynamic/);
  setAxisLocks(w, s, { rotation: yLocked }, { allowPrescribed: true });
  expect(getAxisLocks(w, s).rotation).toEqual(yLocked);
  setBodyType(w, s, 'dynamic', { preserveLocks: true });
  applyTorque(w, s, [0, 10, 0]);
  step(w, 0.1);
  expect(getAngularVelocity(w, s)).toEqual([0, 0, 0]);

  // Invalid options throw atomically.
  expect(() => setBodyType(w, s, 'static', { bad: true } as never)).toThrow();
  expect(() => setAxisLocks(w, s, { rotation: yLocked }, { bad: true } as never)).toThrow();
});

it('applies stored locks to kinematic velocity and leaves kinematic targets free', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 3, gravity });
    const moving = { linearVelocity: [5, 2, 0], angularVelocity: [1, 4, 2] };
    const lift = addBody(w, { type: 'kinematic-velocity', ...moving });
    setAxisLocks(
      w,
      lift,
      { translation: [true, false, false], rotation: yLocked },
      { allowPrescribed: true }
    );
    expect(getLinearVelocity(w, lift)).toEqual([0, 2, 0]);
    expect(getAngularVelocity(w, lift)).toEqual([1, 0, 2]);
    setLinearVelocity(w, lift, moving.linearVelocity);
    setAngularVelocity(w, lift, moving.angularVelocity);
    advance(w, 0.5);
    expect(getLinearVelocity(w, lift)).toEqual([0, 2, 0]);
    expect(getAngularVelocity(w, lift)).toEqual([1, 0, 2]);
    expect(getPosition(w, lift)).toEqual([0, 1, 0]);

    const platform = addBody(w, { type: 'kinematic-position' });
    setAxisLocks(w, platform, { translation: [true, false, false] }, { allowPrescribed: true });
    setKinematicTarget(w, platform, [1, 1, 0]);
    advance(w, 0.5);
    expect(getPosition(w, platform)).toEqual([1, 1, 0]);
  }
});
