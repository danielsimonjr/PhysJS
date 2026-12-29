import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyMultibodyImpulse,
  createMultibody,
  createMultibodyScene,
  createWorld,
  forwardDynamics,
  forwardKinematics,
  getLinearVelocity,
  inverseDynamics,
  inverseKinematics,
  multibodyEnergy,
  multibodyGeneralizedForce,
  multibodyJacobian,
  multibodyMassMatrix,
  setMultibodyDrive,
  setMultibodySphericalDrive,
  stepMultibody,
  stepMultibodyScene,
  type MultibodyLink,
} from '../src/index';

const gravity = [0, 0, 0],
  x = [1, 0, 0],
  identity = [1, 0, 0, 0];
const solid = { mass: 2, inertia: [1, 1, 1] };
const socket: MultibodyLink = { id: 'socket', type: 'spherical', ...solid };
const close = (a: ArrayLike<number>, b: ArrayLike<number>, digits = 10) => {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
};
const turnX = (angle: number) => [Math.cos(angle / 2), Math.sin(angle / 2), 0, 0];
const turnY = (angle: number) => [Math.cos(angle / 2), 0, Math.sin(angle / 2), 0];
const turnZ = (angle: number) => [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
const model = (options: Partial<MultibodyLink> = {}) =>
  createMultibody({ gravity, links: [{ ...socket, ...options }] });

describe('spherical joint coordinates and dynamics', () => {
  it('allocates four positions and three rates, and composes parent, joint and rest rotations in order', () => {
    const m = createMultibody({
      gravity,
      links: [
        { ...solid, id: 'mount', type: 'fixed', rotation: turnZ(Math.PI / 2) },
        {
          ...socket,
          parent: 'mount',
          orientation: turnX(Math.PI / 2),
          rotation: turnY(Math.PI / 2),
          center: x,
          angularVelocity: [1, 2, 3],
        },
        { ...solid, id: 'rod', parent: 'socket', type: 'prismatic', axis: x, coordinate: 0.3 },
      ],
    });
    expect(m.links.map((n) => [n.qIndex, n.dof])).toEqual([
      [-1, -1],
      [0, 0],
      [4, 3],
    ]);
    close(m.position, [...turnX(Math.PI / 2), 0.3]);
    close(m.velocity, [1, 2, 3, 0]);
    const [, f, rod] = forwardKinematics(m);
    close(f!.position, [-1, 0, 0]);
    close(rod!.position, [-1.3, 0, 0]);
    close(f!.angularVelocity, [-2, 1, 3]);
    close(f!.linearVelocity, [0, -3, 1]);
    close(multibodyGeneralizedForce(m, 'socket', gravity, undefined, [1, 2, 3]), [2, -1, 3, 0]);
  });
  it('transports the rate basis in the acceleration of a rotating parent', () => {
    const m = createMultibody({
      gravity,
      links: [
        { ...solid, id: 'mount', type: 'revolute', coordinate: Math.PI / 2, speed: 2 },
        { ...socket, parent: 'mount', center: x, origin: x, angularVelocity: [3, 0, 0] },
      ],
    });
    const f = forwardKinematics(m, [1, 4, 0, 0])[1]!;
    close(f.angularVelocity, [0, 3, 2]);
    close(f.angularAcceleration, [-6, 4, 1]);
    close(f.position, [0, 2, 0]);
    close(f.linearVelocity, [-4, 0, 0]);
    close(f.linearAcceleration, [-2, -8, 0]);
  });
  it('matches Euler’s rigid-body equations without a gimbal singularity', () => {
    const m = model({ inertia: [2, 3, 4], angularVelocity: [1, 2, 3] });
    close(inverseDynamics(m, gravity), [6, -6, 2]);
    close(forwardDynamics(m, gravity), [-3, 2, -0.5]);
    const rotor = model({ orientation: turnY(Math.PI / 2), angularVelocity: [1, 0, 0] });
    stepMultibody(rotor, Math.PI / 2, undefined, 16);
    close(rotor.position, [0.5, 0.5, 0.5, 0.5]);
    close(rotor.velocity, x);
    expect(Math.hypot(...rotor.position)).toBeCloseTo(1, 13);
  });
  it('captures parallel-axis inertia, gravity and arbitrary point impulses at a fixed pivot', () => {
    const m = createMultibody({ gravity: [0, -10, 0], links: [{ ...socket, center: x }] });
    const h = multibodyMassMatrix(m);
    close(h[0]!, [1, 0, 0]);
    close(h[1]!, [0, 3, 0]);
    close(h[2]!, [0, 0, 3]);
    close(inverseDynamics(m, gravity), [0, 0, 20]);
    close(forwardDynamics(m, gravity), [0, 0, -20 / 3]);
    applyMultibodyImpulse(m, 'socket', [0, 3, -3], x, [2, 0, 0]);
    close(m.velocity, [2, 1, 1]);
    expect(multibodyEnergy(m).kinetic).toBeCloseTo(5, 10);
  });
  it('matches the assembled mass, bias and Jacobian on a moving asymmetric tree', () => {
    const m = createMultibody({
      floatingBase: {
        ...solid,
        id: 'root',
        angularVelocity: [1, 2, 3],
        rotation: [0.2, -0.1, 0.4, 0.5],
      },
      links: [
        {
          ...socket,
          origin: x,
          center: [0.1, 0.2, 0.3],
          inertia: [0.6, 0.9, 0.7],
          angularVelocity: [0.3, -0.2, 1],
          orientation: [1, 2, -3, 4],
        },
        {
          ...socket,
          parent: 'socket',
          id: 'ball',
          center: x,
          origin: [0.5, 0, 0.6],
          rotation: turnY(0.3),
          angularVelocity: [0.5, 0.7, -0.2],
        },
        {
          ...solid,
          parent: 'ball',
          id: 'tool',
          type: 'revolute',
          coordinate: 0.4,
          speed: 1,
          center: x,
        },
      ],
    });
    expect([m.links[3]!.qIndex, m.links[3]!.dof]).toEqual([15, 12]);
    const f = forwardKinematics(m).at(-1)!;
    const product = (a: number[][], v: Float64Array) =>
      a.map((row) => row.reduce((s, x, i) => s + x * v[i]!, 0));
    close(product(multibodyJacobian(m, 'tool'), m.velocity), [
      ...f.linearVelocity,
      ...f.angularVelocity,
    ]);
    const acceleration = m.velocity.map((_, i) => Math.sin(i)),
      bias = inverseDynamics(m, new Float64Array(m.velocity.length));
    const effort = inverseDynamics(m, acceleration);
    close(
      effort,
      product(multibodyMassMatrix(m), acceleration).map((x, i) => x + bias[i]!)
    );
    close(forwardDynamics(m, effort), acceleration, 9);
    const twice = multibodyMassMatrix(m)
      .map((row, i) => m.velocity[i]! * row.reduce((s, x, j) => s + x * m.velocity[j]!, 0))
      .reduce((a, b) => a + b);
    expect(multibodyEnergy(m).kinetic).toBeCloseTo(twice / 2, 10);
  });
  it('recoils against a relative angular impulse while conserving total angular momentum', () => {
    const m = createMultibody({
      gravity,
      floatingBase: { ...solid, id: 'root', rotation: turnZ(Math.PI / 2) },
      links: [socket],
    });
    stepMultibody(m, 0.1, [0, 0, 0, 0, 0, 0, 1, 0, 0]);
    close(m.velocity, [0, 0, 0, 0, -0.1, 0, 0.2, 0, 0]);
    const [a, b] = forwardKinematics(m);
    close(a!.angularVelocity, [0, -0.1, 0]);
    close(b!.angularVelocity, [0, 0.1, 0]);
  });
});

describe('spherical control and constraints', () => {
  it('uses shortest-arc quaternion PD and clips each parent torque component', () => {
    const drive = { target: turnX(0.5), stiffness: 100, damping: 10, maxEffort: 100 };
    const m = model({ sphericalDrive: drive });
    stepMultibody(m, 0.1);
    close(m.velocity, [5 / 3, 0, 0]);
    close(m.motorEffort, [50 / 3, 0, 0]);
    close(m.position, turnX(1 / 6));
    for (const sign of [-1, 1]) {
      const joint = model();
      setMultibodySphericalDrive(joint, 'socket', {
        ...drive,
        target: [0, 0, sign, 0],
        maxEffort: 3,
      });
      stepMultibody(joint, 0.1);
      close(joint.motorEffort, [0, 3, 0]);
      setMultibodySphericalDrive(joint, 'socket');
      stepMultibody(joint, 0.1);
      close(joint.motorEffort, gravity);
      close(joint.velocity, [0, 0.3, 0]);
    }
    expect(() => setMultibodyDrive(m, 'socket')).toThrow();
  });
  it('reacts to a swing stop along a diagonal and a signed twist stop independently', () => {
    const swing = model({ angularVelocity: [0, 3, 4], coneAngle: 0.2 });
    stepMultibody(swing, 0.1);
    close(swing.velocity, [0, 1.2, 1.6]);
    close(swing.limitImpulse, [0, -1.8, -2.4]);
    close(swing.position, [Math.cos(0.1), 0, 0.6 * Math.sin(0.1), 0.8 * Math.sin(0.1)]);
    stepMultibody(swing, 0.1);
    close(swing.velocity, gravity);
    const twist = model({ axis: [0, 0, 1], twistLimits: [-0.2, 0.4], angularVelocity: [0, 0, -4] });
    stepMultibody(twist, 0.1);
    close(twist.position, turnZ(-0.2));
    close(twist.limitImpulse, [0, 0, 2]);
    stepMultibody(twist, 0.1);
    close(twist.velocity, gravity);
  });
  it('allows only axial rotation at zero cone angle and transmits all torque through a locked socket', () => {
    const m = model({ coneAngle: 0, axis: [0, 1, 0], angularVelocity: [1, 2, 3] });
    stepMultibody(m, 0.1);
    close(m.velocity, [0, 2, 0]);
    close(m.position, turnY(0.2));
    close(m.limitImpulse, [-1, 0, -3]);
    const locked = model({ coneAngle: 0, twistLimits: [0, 0] });
    stepMultibody(locked, 0.1, [10, 20, 30]);
    close(locked.velocity, gravity);
    close(locked.limitImpulse, [-1, -2, -3]);
  });
  it('fits a quaternion and material point on a spherical socket with a locked floating root', () => {
    const m = createMultibody({
      gravity,
      floatingBase: { ...solid, id: 'base' },
      links: [{ ...socket, center: x }],
    });
    const fit = inverseKinematics(
      m,
      [{ id: 'socket', position: [0, 1, 0], rotation: [-0.5, -0.5, -0.5, -0.5] }],
      { lockBase: true, tolerance: 1e-9 }
    );
    expect(fit.converged).toBe(true);
    close(fit.position, [0, 0, 0, ...identity, 0.5, 0.5, 0.5, 0.5], 8);
    close(m.position, [0, 0, 0, ...identity, ...identity]);
    const limited = model({ coneAngle: 0.3, twistLimits: [-0.4, 0.4] });
    const impossible = inverseKinematics(limited, [{ id: 'socket', rotation: turnY(1) }]);
    expect(impossible.converged).toBe(false);
    close(impossible.position, turnY(0.3), 8);
  });
  it('resolves a link impact on the second angular component, including a fully locked pivot', () => {
    for (const locked of [false, true]) {
      const world = createWorld({ dims: 3, gravity });
      const m = model({ center: x, ...(locked && { coneAngle: 0, twistLimits: [0, 0] }) });
      const shape = {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        friction: 0,
        restitution: 1,
        contributesMass: false,
      } as const;
      const scene = createMultibodyScene(world, m, new Map([['socket', [shape]]]));
      const incoming = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: [0.1, 0.1, 0.1],
        position: [1, 0, 1],
        linearVelocity: [0, 0, -2],
      });
      addCollider(world, incoming, shape);
      const [p] = stepMultibodyScene(scene, 0.01);
      expect(p!.normalImpulse).toBeCloseTo(locked ? 4 : 3, 9);
      close(m.velocity, locked ? gravity : [0, 1, 0]);
      close(getLinearVelocity(world, incoming), [0, 0, locked ? 2 : 1]);
      if (locked) close(m.limitImpulse, [0, -4, 0]);
    }
  });
  it('rejects incompatible and malformed spherical inputs before modifying state', () => {
    for (const options of [
      { axis: gravity },
      { orientation: [0, 0, 0, 0] },
      { angularVelocity: [0, 1] },
      { speed: 1 },
      { coordinate: 1 },
      { limits: [0, 1] },
      { coneAngle: 4 },
      { coneAngle: 0.1, orientation: turnY(0.2) },
      { twistLimits: [1, -1] },
      { twistLimits: [-0.1, 0.1], orientation: turnX(0.2) },
      { type: 'fixed' as const, orientation: identity },
    ])
      expect(() => model(options)).toThrow();
    const m = model();
    expect(() =>
      setMultibodySphericalDrive(m, 'socket', {
        target: identity,
        stiffness: 0,
        damping: 0,
        maxEffort: 1,
      })
    ).toThrow();
    m.position.fill(0);
    expect(() => stepMultibody(m, 0.1)).toThrow();
    expect(m.time).toBe(0);
  });
});

it('solves a previously centred cone stop during a sudden oblique impact', () => {
  const world = createWorld({ dims: 3, gravity });
  const m = model({ center: x, coneAngle: 0.005 });
  const shape = {
    shape: { type: 'sphere', radius: 0.5 },
    density: 1,
    friction: 0,
    restitution: 1,
    contributesMass: false,
  } as const;
  const scene = createMultibodyScene(world, m, new Map([['socket', [shape]]]));
  const incoming = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [0.1, 0.1, 0.1],
    position: [1, 0.6, 0.8],
    linearVelocity: [0, -1.2, -1.6],
  });
  addCollider(world, incoming, shape);
  const [p] = stepMultibodyScene(scene, 0.01);
  expect(p!.normalImpulse).toBeCloseTo(3.5, 9);
  close(m.velocity, [0, 0.4, -0.3]);
  close(m.limitImpulse, [0, -1.6, 1.2]);
  close(getLinearVelocity(world, incoming), [0, 0.9, 1.2]);
});

it('couples anisotropic swing bounds to the implicit drive without injecting energy', () => {
  const m = model({
    inertia: [2, 3, 4],
    angularVelocity: [0, 2, 3],
    coneAngle: 0.1,
    sphericalDrive: { target: identity, stiffness: 0, damping: 5, maxEffort: 100 },
  });
  const before = multibodyEnergy(m).kinetic;
  stepMultibody(m, 0.1);
  // The gyroscopic term drives the free twist axis. Only swing is bounded.
  expect(m.velocity[0]).toBeCloseTo(-0.24, 10);
  expect(Math.hypot(...m.velocity.slice(1))).toBeCloseTo(1, 9);
  expect(multibodyEnergy(m).kinetic).toBeLessThan(before);
  const [, a, b] = m.velocity;
  const [, ia, ib] = m.limitImpulse;
  expect(a! * ib! - b! * ia!).toBeCloseTo(0, 9);
  expect(ia!).toBeCloseTo(3 * (a! - 2) + 0.5 * a!, 9);
  expect(ib!).toBeCloseTo(4 * (b! - 3) + 0.5 * b!, 9);
});

it('compares a spherical pendulum with a transverse launch against measured 3D trajectories', () => {
  // Direct ChLinkLockSpherical and Rapier JointData.spherical captures. See MULTIBODY.md.
  const chrono = [
    [0.4334001326491902, -0.8726121033466279, 0.22590236338520597],
    [-0.004307670971819465, -0.9539275032934545, 0.3006871492347723],
    [-0.437408787859435, -0.8871096592933556, 0.14848603990351308],
    [-0.5879477608161601, -0.8016303264244578, -0.10931605263640126],
  ];
  const rapier = [
    [0.43517449498176575, -0.871536374092102, 0.22594256699085236],
    [-0.0012718122452497482, -0.9536334276199341, 0.3009754419326782],
    [-0.43503132462501526, -0.8880192637443542, 0.14890475571155548],
    [-0.5871889591217041, -0.80205899477005, -0.10914137214422226],
  ];
  const m = createMultibody(
    JSON.parse(
      readFileSync(new URL('../../examples/spherical-pendulum.json', import.meta.url), 'utf8')
    )
  );
  close(forwardKinematics(m)[0]!.linearVelocity, [0, 0, 1]);
  for (let sample = 0; sample < 4; sample++) {
    stepMultibody(m, 0.25, undefined, 60);
    const { position } = forwardKinematics(m)[0]!;
    const distance = (ref: number[]) => Math.hypot(...position.map((x, i) => x - ref[i]!));
    expect(distance(chrono[sample]!)).toBeLessThan(0.0003);
    expect(distance(rapier[sample]!)).toBeLessThan(0.0035);
    expect(Math.hypot(...position)).toBeCloseTo(1, 12);
    expect(Math.hypot(...m.position)).toBeCloseTo(1, 12);
  }
});

it('matches recorded rigid pendulum periods for the three spatial solvers', () => {
  const samples = JSON.parse(
    readFileSync(new URL('./fixtures/mechanisms.json', import.meta.url), 'utf8')
  ) as Record<string, { dims: number; pendulum: { crossings: [number, number] } }>;
  const m = createMultibody({
    gravity: [0, -9.81, 0],
    links: [
      { ...socket, center: [0, -1, 0], orientation: turnZ(0.2), inertia: [0.008, 0.008, 0.008] },
    ],
  });
  let last = Math.sin(0.2);
  const crossings: number[] = [];
  for (let i = 0; i < 480; i++) {
    stepMultibody(m, 1 / 120);
    const x = forwardKinematics(m)[0]!.position[0]!;
    if (last > 0 && x <= 0) crossings.push((i + last / (last - x)) / 120);
    last = x;
  }
  expect(crossings).toHaveLength(2);
  const period = crossings[1]! - crossings[0]!;
  for (const sample of Object.values(samples)) {
    if (sample.dims !== 3) continue;
    const [a, b] = sample.pendulum.crossings;
    expect(Math.abs(period - (b - a))).toBeLessThan(0.0002);
  }
});
