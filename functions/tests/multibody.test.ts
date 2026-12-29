import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  applyMultibodyImpulse,
  createMultibody,
  createUrdfMultibodyScene,
  forwardDynamics,
  forwardKinematics,
  inverseDynamics,
  inverseKinematics,
  multibodyEnergy,
  multibodyContactFeedback,
  multibodyFromUrdf,
  multibodyGeneralizedForce,
  multibodyJacobian,
  multibodyMassMatrix,
  setMultibodyTargets,
  setMultibodyDrive,
  stepMultibody,
  stepMultibodyScene,
  type MultibodyLink,
  addBody,
  addCollider,
  createWorld,
  getBodyType,
  getLinearVelocity,
  getMass,
  getPosition,
  setPosition,
  getRotation,
  importUrdf,
  step,
  type UrdfNode,
} from '../src/index';

const zero = [0, 0, 0],
  x = [1, 0, 0],
  y = [0, 1, 0];
const payload = { mass: 2, inertia: [0.2, 0.3, 0.4] };
const hinge: MultibodyLink = { id: 'arm', type: 'revolute', center: [0.5, 0, 0], ...payload };
const slider: MultibodyLink = { id: 'slide', type: 'prismatic', axis: x, ...payload };
const close = (a: ArrayLike<number>, b: ArrayLike<number>, digits = 10) => {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
};

describe('reduced-coordinate dynamics', () => {
  it('includes rotational inertia and lever-arm gravitational torque for a pendulum', () => {
    const m = createMultibody({ links: [hinge], gravity: [0, -10, 0] });
    close(multibodyMassMatrix(m)[0]!, [0.9]);
    close(inverseDynamics(m, [3]), [12.7]);
    close(forwardDynamics(m, [0]), [-10 / 0.9]);
    m.position[0] = Math.PI / 2;
    m.velocity[0] = 4;
    const f = forwardKinematics(m, [3])[0]!;
    close(f.position, [0, 0.5, 0]);
    close(f.linearVelocity, [-2, 0, 0]);
    close(f.linearAcceleration, [-1.5, -8, 0]);
    close(forwardDynamics(m, [0]), [0]);
  });
  it('recovers centrifugal and Coriolis terms of a polar mechanism', () => {
    const m = createMultibody({
      gravity: zero,
      links: [
        { ...hinge, center: zero, speed: 3 },
        { ...slider, parent: 'arm', coordinate: 2, speed: 1 },
      ],
    });
    close(forwardKinematics(m)[1]!.linearAcceleration, [-18, 6, 0]);
    close(multibodyMassMatrix(m)[0]!, [8.8, 0]);
    close(inverseDynamics(m, [0, 0]), [24, -36]);
    close(forwardDynamics(m, [0, 0]), [-24 / 8.8, 18]);
  });
  it('propagates across rotated frames, fixed links and branches with independent coordinates', () => {
    const m = createMultibody({
      links: [
        { ...hinge, type: 'hinge', axis: [0, 1, 1], coordinate: 0.2, speed: 3 },
        {
          ...payload,
          id: 'flange',
          type: 'fixed',
          parent: 'arm',
          origin: x,
          rotation: [1, 1, 0, 0],
        },
        { ...slider, parent: 'flange', axis: y, coordinate: -0.8, speed: 2 },
        {
          ...hinge,
          id: 'left',
          type: 'hinge',
          axis: [2, -1, 0],
          parent: 'slide',
          coordinate: 0.3,
          speed: -0.9,
        },
        { ...hinge, id: 'right', parent: 'arm', coordinate: -1, speed: 0.4 },
      ],
    });
    const qdd = [1, -2, 3, 0.67];
    const q = m.position.slice(),
      v = m.velocity.slice();
    const f = forwardKinematics(m, qdd)[3]!;
    const jac = multibodyJacobian(m, 'left');
    close(
      jac.map((row) => row.reduce((s, j, i) => s + j * v[i]!, 0)),
      [...f.linearVelocity, ...f.angularVelocity]
    );
    expect(jac.every((row) => row[3] === 0)).toBe(true);
    const matrix = multibodyMassMatrix(m);
    expect(matrix[3]![1]).toBe(0);
    expect(matrix[3]![0]).not.toBe(0);
    close(forwardDynamics(m, inverseDynamics(m, qdd)), qdd);
    // Differentiate the spatial velocity along a quadratic joint trajectory.
    const sample = (t: number) => {
      m.position.set(q.map((p, i) => p + t * v[i]! + 0.5 * t * t * qdd[i]!));
      m.velocity.set(v.map((u, i) => u + t * qdd[i]!));
      const frame = forwardKinematics(m)[3]!;
      return [...frame.linearVelocity, ...frame.angularVelocity];
    };
    const h = 1e-5,
      plus = sample(h),
      minus = sample(-h);
    close(
      plus.map((z, i) => (z - minus[i]!) / (2 * h)),
      [...f.linearAcceleration, ...f.angularAcceleration],
      7
    );
  });
  it('projects force and free moment to the joints, conserving the impulse along a free axis', () => {
    const m = createMultibody({ gravity: zero, links: [hinge, { ...slider, parent: 'arm' }] });
    close(multibodyGeneralizedForce(m, 'slide', [1, 2, 0], [2, 0, 0], [0, 0, -1]), [3, 1]);
    applyMultibodyImpulse(m, 'slide', [1, 2, 0], [2, 0, 0], [0, 0, -1]);
    close(m.velocity, [3 / 1.8, 0.5]);
    expect(() => applyMultibodyImpulse(m, 'none', x)).toThrow();
  });
  it('couples active stops to free coordinates while preserving total momentum', () => {
    const m = createMultibody({
      gravity: zero,
      links: [
        slider,
        { ...slider, id: 'child', parent: 'slide', limits: [0, 1], coordinate: 1, speed: 2 },
      ],
    });
    stepMultibody(m, 0.1);
    close(m.position, [0.1, 1]);
    close(m.velocity, [1, 0]);
    close(m.limitImpulse, [0, -2]);
    stepMultibody(m, 0.1, [0, -2]);
    close(m.velocity, [1.1, -0.2]);
    close(m.limitImpulse, [0, 0]);
  });
  it('solves backward PD drives together with stops, including saturation and bilateral locks', () => {
    const drive = { stiffness: 100, damping: 10, target: 1, maxEffort: 100 };
    const m = createMultibody({
      gravity: zero,
      links: [
        { ...slider, drive },
        { ...slider, id: 'brake', drive: { ...drive, maxEffort: 5 }, limits: [0, 0] },
        { ...slider, id: 'end', drive, limits: [0, 0.1] },
        { ...slider, id: 'pull', drive: { ...drive, target: -1, maxEffort: 5 }, limits: [0, 1] },
      ],
    });
    stepMultibody(m, 0.1);
    close(m.velocity, [2.5, 0, 1, 0]);
    close(m.motorEffort, [50, 5, 80, -5]);
    close(m.limitImpulse, [0, -0.5, -6, 0.5]);
  });
  it('accepts fixed payloads with no DOF and rejects malformed trees and invalid steps atomically', () => {
    const m = createMultibody({ links: [{ ...payload, id: 'base', type: 'fixed' }] });
    expect(multibodyMassMatrix(m)).toEqual([]);
    close(forwardDynamics(m, []), []);
    stepMultibody(m, 0.1);
    expect(m.time).toBe(0.1);
    for (const links of [
      [slider, slider],
      [{ ...slider, parent: 'slide' }],
      [{ ...slider, axis: zero }],
      [{ ...hinge, rotation: [0, 0, 0, 0] }],
      [{ ...hinge, inertia: [1, 1, 3] }],
      [{ ...hinge, limits: [1, 2] }],
    ])
      expect(() => createMultibody({ links })).toThrow();
    const s = createMultibody({ links: [slider] });
    expect(() => stepMultibody(s, 1, [NaN])).toThrow();
    expect(() => stepMultibody(s, 1, [], 3)).toThrow();
    expect(() => stepMultibody(s, 1, [1], 0)).toThrow();
    expect(() => stepMultibody(s, 10, [Number.MAX_VALUE], 2)).toThrow();
    close(s.position, [0]);
    close(s.velocity, [0]);
    expect(s.time).toBe(0);
  });
  it('integrates the articulation example reproducibly with bounded drives', () => {
    const descriptor = JSON.parse(
      readFileSync(new URL('../../examples/articulation.json', import.meta.url), 'utf8')
    );
    const a = createMultibody(descriptor),
      b = createMultibody(descriptor);
    stepMultibody(a, 0.1, undefined, 10);
    for (let i = 0; i < 10; i++) stepMultibody(b, 0.01);
    close(a.position, b.position);
    close(a.velocity, b.velocity);
    expect(a.position.every((v) => v > 0)).toBe(true);
    expect(Math.abs(a.motorEffort[0]!)).toBeLessThanOrEqual(12 + 1e-12);
  });
});

describe('world coupling', () => {
  it('queues planar targets after checking all mappings', () => {
    const m = createMultibody({ links: [hinge, { ...slider, parent: 'arm' }] });
    const w = createWorld({ dims: 2 });
    const a = addBody(w, { type: 'kinematic-position' }),
      b = addBody(w, { type: 'static' });
    m.position[0] = Math.PI / 2;
    expect(() =>
      setMultibodyTargets(
        w,
        m,
        new Map([
          ['arm', a],
          ['slide', b],
        ])
      )
    ).toThrow();
    expect(w.targets).toBeUndefined();
    setMultibodyTargets(w, m, new Map([['arm', a]]));
    step(w, 0.1);
    close(getPosition(w, a), [0, 0.5]);
    close(getRotation(w, a), [Math.PI / 2]);
  });
  it('returns signed world contact impulses for either proxy order', () => {
    for (const first of [true, false]) {
      const m = createMultibody({ links: [slider], gravity: zero });
      const w = createWorld({ dims: 3, gravity: zero });
      const a = addBody(w, { type: 'kinematic-position' });
      const b = addBody(w, { type: 'dynamic', position: x, linearVelocity: [-1, 0, 0] });
      for (const body of first ? [a, b] : [b, a])
        addCollider(w, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
      const postSolve = multibodyContactFeedback(m, new Map([['slide', a]]));
      step(w, 0.01, { postSolve });
      expect(m.velocity[0]).toBeLessThan(0);
      expect(2 * m.velocity[0]! + getMass(w, b) * getLinearVelocity(w, b)[0]!).toBeCloseTo(
        -getMass(w, b),
        8
      );
    }
  });
  it('converts URDF principal poses, offset joints, limits and collisions to a new kinematic world', () => {
    function el(
      nodeName: string,
      attrs: Record<string, string>,
      ...childNodes: UrdfNode[]
    ): UrdfNode {
      return { nodeName, nodeType: 1, childNodes, getAttribute: (key) => attrs[key] ?? null };
    }
    const link = (name: string) =>
      el(
        'link',
        { name },
        el(
          'inertial',
          {},
          el('origin', { xyz: '0.5 0 0', rpy: '0.3 0 0' }),
          el('mass', { value: '2' }),
          el('inertia', { ixx: '1', ixy: '0.1', ixz: '0', iyy: '1.2', iyz: '0', izz: '1.4' })
        ),
        el('collision', {}, el('geometry', {}, el('sphere', { radius: '0.2' })))
      );
    const joint = (parent: string, name: string, type: string) =>
      el(
        'joint',
        { name, type },
        el('parent', { link: parent }),
        el('child', { link: name }),
        el('origin', { xyz: '0 0 1', rpy: '0 0 0.2' }),
        el('axis', { xyz: '0 1 0' }),
        el('limit', { lower: '-1', upper: '2' })
      );
    const doc = {
      documentElement: el(
        'robot',
        { name: 'arm' },
        link('base'),
        link('slide'),
        link('tip'),
        joint('base', 'slide', 'prismatic'),
        joint('slide', 'tip', 'revolute')
      ),
    };
    const robot = importUrdf(doc);
    const free = importUrdf(doc, { fixedBase: false });
    const floating = multibodyFromUrdf(free);
    expect(floating.velocity.length).toBe(8);
    for (const frame of forwardKinematics(floating)) {
      const h = free.bodies.get(frame.id)!;
      close(frame.position, getPosition(free.world, h));
      close(frame.rotation, getRotation(free.world, h));
    }
    const scene = createUrdfMultibodyScene(free);
    expect(scene.bodies.get('base')).toBe(scene.root);
    stepMultibodyScene(scene, 0.01);
    close(getPosition(scene.world, scene.root), forwardKinematics(scene.multibody)[0]!.position);
    expect(getBodyType(scene.world, scene.root)).toBe('kinematic-position');
    const { world, multibody, bodies, root } = createUrdfMultibodyScene(robot);
    expect(getBodyType(world, root)).toBe('static');
    expect(getBodyType(world, bodies.get('tip')!)).toBe('kinematic-position');
    expect(world.colliders.byHandle.size).toBe(3);
    for (const f of forwardKinematics(multibody)) {
      const body = robot.bodies.get(f.id)!;
      close(f.position, getPosition(robot.world, body));
      close(f.rotation, getRotation(robot.world, body));
    }
    expect(multibody.links[1]!.limits).toEqual([-1, 2]);
    const fixedScene = { world, multibody, bodies, root };
    // Place the base sphere directly on its child. Only 'all' counts this pair.
    const pose = getPosition(world, root);
    setPosition(world, root, [0, -0.399, 1]);
    expect(stepMultibodyScene(fixedScene, 0.001)).toHaveLength(0);
    expect(stepMultibodyScene(fixedScene, 0.001, { selfCollision: 'all' })).toHaveLength(1);
    setPosition(world, root, pose);
    multibody.position.set([0.2, 0.4]);
    setMultibodyTargets(world, multibody, bodies);
    step(world, 0.1);
    close(getPosition(world, bodies.get('tip')!), forwardKinematics(multibody)[1]!.position);
  });
});

describe('floating-base dynamics', () => {
  const base = { id: 'root', ...payload };
  const none = [0, 0, 0, 0, 0, 0, 0];
  it('preserves relative pose in free fall and recoils against an internal linear drive', () => {
    const m = createMultibody({ floatingBase: base, links: [slider], gravity: [0, -10, 0] });
    close(forwardDynamics(m, none), [0, -10, 0, 0, 0, 0, 0]);
    close(forwardDynamics(m, [0, 0, 0, 0, 0, 0, 2]), [-1, -10, 0, 0, 0, 0, 2]);
    stepMultibody(m, 0.1, [0, 0, 0, 0, 0, 0, 2]);
    const [a, b] = forwardKinematics(m);
    close(a!.linearVelocity, [-0.1, -1, 0]);
    close(b!.linearVelocity, [0.1, -1, 0]);
    close(a!.position, [-0.01, -0.1, 0]);
    close(b!.position, [0.01, -0.1, 0]);
    expect(m.links[1]!.qIndex).toBe(7);
    expect(m.links[1]!.dof).toBe(6);
  });
  it('carries root angular momentum through a coaxial joint and integrates the root quaternion', () => {
    const m = createMultibody({
      floatingBase: base,
      links: [{ ...hinge, center: zero }],
      gravity: zero,
    });
    close(forwardDynamics(m, [0, 0, 0, 0, 0, 0, 0.4]), [0, 0, 0, 0, 0, -1, 2]);
    applyMultibodyImpulse(m, 'arm', zero, undefined, [0, 0, 0.4]);
    close(m.velocity, [0, 0, 0, 0, 0, 0, 1]);
    applyMultibodyImpulse(m, 'root', zero, undefined, [0, 0, 0.4]);
    close(m.velocity, [0, 0, 0, 0, 0, 1, 0]);
    stepMultibody(m, Math.PI / 2, undefined, 8);
    close(m.position, [0, 0, 0, Math.SQRT1_2, 0, 0, Math.SQRT1_2, 0]);
    close(forwardKinematics(m)[1]!.angularVelocity, [0, 0, 1]);
  });
  it('solves floating joint stops, off-centre loads and the gyroscopic torque of an asymmetric body', () => {
    const m = createMultibody({
      floatingBase: base,
      links: [{ ...slider, limits: [0, 0.1], speed: 2 }],
      gravity: zero,
    });
    stepMultibody(m, 0.1);
    close(m.velocity, [0.5, 0, 0, 0, 0, 0, 1]);
    close(m.limitImpulse, [0, 0, 0, 0, 0, 0, -1]);
    close(multibodyGeneralizedForce(m, 'slide', y, [1.05, 0, 0]), [0, 1, 0, 0, 0, 1, 0]);
    applyMultibodyImpulse(m, 'slide', y, [1.05, 0, 0]);
    const frames = forwardKinematics(m);
    expect(frames[0]!.linearVelocity[1]! + frames[1]!.linearVelocity[1]!).toBeCloseTo(0.5, 10);
    const free = createMultibody({
      floatingBase: { ...base, angularVelocity: [1, 2, 3] },
      links: [],
      gravity: zero,
    });
    close(inverseDynamics(free, none.slice(1)), [0, 0, 0, 0.6, -0.6, 0.2]);
    close(forwardDynamics(free, none.slice(1)), [0, 0, 0, -3, 2, -0.5]);
  });
});

describe('multibody inverse kinematics and diagnostics', () => {
  const elbow: MultibodyLink = { ...hinge, id: 'elbow', parent: 'arm', origin: [0.5, 0, 0] };
  const offset = [0.5, 0, 0];
  it('reaches a tool point from a singular fully extended pose without editing the mechanism', () => {
    const m = createMultibody({ links: [hinge, elbow] });
    const result = inverseKinematics(m, [{ id: 'elbow', position: x, offset }]);
    expect(result.converged).toBe(true);
    close(m.position, [0, 0]);
    close(m.velocity, [0, 0]);
    expect(Math.abs(result.position[1]!)).toBeCloseTo((2 * Math.PI) / 3, 6);
    expect(result.positionError).toBeLessThan(1e-6);
    const out = inverseKinematics(m, [{ id: 'elbow', position: [3, 0, 0], offset }]);
    expect(out.converged).toBe(false);
    expect(out.positionError).toBeCloseTo(1, 10);
    close(out.position, [0, 0]);
  });
  it('combines positional and orientation targets with quaternion sign equivalence', () => {
    const m = createMultibody({ links: [hinge, elbow] });
    const result = inverseKinematics(m, [
      { id: 'arm', position: offset },
      { id: 'elbow', position: [1, 1, 0], offset, rotation: [-1, 0, 0, -1] },
    ]);
    expect(result.converged).toBe(true);
    expect(result.rotationError).toBeLessThan(1e-6);
    close(result.position, [0, Math.PI / 2], 6);
  });
  it('obeys hard bounds, fixed coordinates, target weights and iteration budgets', () => {
    const m = createMultibody({
      links: [
        { ...slider, limits: [0, 0.4] },
        { ...hinge, limits: [0, 0] },
      ],
    });
    const out = inverseKinematics(m, [
      { id: 'slide', position: x },
      { id: 'arm', position: y },
    ]);
    expect(out.converged).toBe(false);
    close(out.position, [0.4, 0]);
    const fit = inverseKinematics(m, [
      { id: 'slide', position: x },
      { id: 'slide', position: zero, positionWeight: 3 },
    ]);
    expect(fit.converged).toBe(false);
    close(fit.position, [0.25, 0], 6);
    const short = inverseKinematics(m, [{ id: 'slide', position: x }], {
      maxIterations: 1,
      maxStep: 0.1,
    });
    expect(short.iterations).toBe(1);
    close(short.position, [0.1, 0]);
    expect(() => inverseKinematics(m, [])).toThrow();
    expect(() => inverseKinematics(m, [{ id: 'unknown', position: x }])).toThrow();
    expect(() => inverseKinematics(m, [{ id: 'arm', rotation: [0, 0, 0, 0] }])).toThrow();
  });
  it('solves noncommuting rotation targets on a free root, or holds it fixed on request', () => {
    const m = createMultibody({
      floatingBase: { ...payload, id: 'base', rotation: [1, 1, 0, 0] },
      links: [],
    });
    const goal = [{ id: 'base', position: [2, -1, 0], offset: x, rotation: [1, 0, 1, 0] }];
    const fit = inverseKinematics(m, goal);
    expect(fit.converged).toBe(true);
    close(fit.position, [2, -1, 1, Math.SQRT1_2, 0, Math.SQRT1_2, 0], 5);
    const locked = inverseKinematics(m, goal, { lockBase: true });
    expect(locked.converged).toBe(false);
    close(locked.position, m.position);
  });
  it('measures gravitational potential and both kinetic terms, including fixed payloads', () => {
    const m = createMultibody({
      gravity: [0, -10, 0],
      links: [
        { ...hinge, coordinate: Math.PI / 2, speed: 2 },
        { ...payload, type: 'fixed', id: 'tool', parent: 'arm', origin: offset },
      ],
    });
    const e = multibodyEnergy(m);
    expect(e.potential).toBeCloseTo(30, 10);
    expect(e.kinetic).toBeCloseTo(6.6, 10);
    expect(e.total).toBeCloseTo(36.6, 10);
    expect(e.kinetic).toBeCloseTo(2 * multibodyMassMatrix(m)[0]![0]!, 10);
  });
});

it('replaces a running drive and validates new settings before applying them', () => {
  const m = createMultibody({ links: [slider], gravity: zero });
  const drive = { target: 0, speed: 1, stiffness: 0, damping: 20, maxEffort: 2 };
  setMultibodyDrive(m, 'slide', drive);
  drive.speed = -1;
  expect(() => setMultibodyDrive(m, 'slide', { ...drive, stiffness: -1 })).toThrow();
  stepMultibody(m, 0.1);
  close(m.velocity, [0.1]);
  setMultibodyDrive(m, 'slide', drive);
  stepMultibody(m, 0.1);
  close(m.velocity, [0]);
  setMultibodyDrive(m, 'slide');
  stepMultibody(m, 0.1);
  close(m.motorEffort, [0]);
});

describe('floating-base integration checks', () => {
  const root = {
    id: 'base',
    mass: 2,
    inertia: [1, 2, 2.5],
    position: [1, 2, 3],
    rotation: [1, 0, 1, 0],
  };
  it('uses world-axis loads at a 90-degree pitch and composes half turns without an Euler singularity', () => {
    const body = createMultibody({ floatingBase: root, gravity: zero, links: [] });
    const wrench = multibodyGeneralizedForce(body, 'base', [0, 6, 0], [1, 2, 4], [0, 0, 3]);
    close(wrench, [0, 6, 0, -6, 0, 3]);
    close(forwardDynamics(body, wrench), [0, 3, 0, -2.4, 0, 3]);
    body.velocity[5] = 2 * Math.PI;
    stepMultibody(body, 0.5, undefined, 20);
    close(body.position, [1, 2, 3, 0, -Math.SQRT1_2, 0, Math.SQRT1_2]);
    expect(Math.hypot(...body.position.slice(3))).toBeCloseTo(1, 12);
    const time = body.time,
      velocity = body.velocity.slice();
    body.position.fill(0, 3, 7);
    expect(() => stepMultibody(body, 0.1, wrench)).toThrow('rotation');
    expect(body.time).toBe(time);
    expect(body.velocity).toEqual(velocity);
  });
  it('balances external loads across a moving tree and repeats the trajectory exactly', () => {
    const make = () =>
      createMultibody({
        floatingBase: { ...root, angularVelocity: [1, -2, 0.7], linearVelocity: [0, 1, 1] },
        links: [
          { ...hinge, type: 'hinge', axis: [-1, 2, 1], coordinate: 0.35, speed: -2, origin: y },
          { ...slider, parent: 'arm', coordinate: 0.25, speed: 0.2, limits: [0, 0.35] },
          { ...payload, id: 'payload', type: 'fixed', origin: [0, 0, 0.5], parent: 'slide' },
        ],
        gravity: [1, -9, 0],
      });
    const run = () => {
      const m = make();
      const force = [3, -1, 5];
      const applied = multibodyGeneralizedForce(m, 'payload', force, [2, -1, 0.5], [1, 0, -2]);
      applied[6]! += 0.6; // internal torque
      const frames = forwardKinematics(m, forwardDynamics(m, applied));
      const net = zero.map((_, i) =>
        frames.reduce(
          (sum, frame, j) =>
            sum + m.links[j]!.mass * (frame.linearAcceleration[i]! - m.gravity[i]!),
          0
        )
      );
      close(net, force);
      applyMultibodyImpulse(m, 'arm', x, [2, 0, 0]);
      stepMultibody(m, 0.05, applied, 10);
      return m;
    };
    const a = run(),
      b = run();
    expect(a.position).toEqual(b.position);
    expect(a.velocity).toEqual(b.velocity);
    expect(a.limitImpulse).toEqual(b.limitImpulse);
  });
});
