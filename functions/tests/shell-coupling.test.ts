import { it, expect } from 'bun:test';
import {
  createWorld,
  addBody,
  applyForce,
  checksum,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  setKinematicTarget,
  setBodyEnabled,
  removeBody,
  createShellCoupling,
  stepCoupledShell,
  createSpatialShell,
  createSparseSpatialShell,
  stepSpatialShell,
  type SpatialShellOptions,
} from '../src/index';

const blank = () => createWorld({ dims: 3, gravity: [0, 0, 0] });
const fixed = Array<boolean>(6).fill(true);
const center = [0.72, 0.38, 0.048];
const inertia = Array<number>(3).fill(0.4 * 0.25 * 0.025 ** 2);
function input(flexible = false): SpatialShellOptions {
  return {
    nodes: [
      ...[
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ].map((xy) => ({
        position: [...xy, 0],
        fixed: Array<boolean>(6).fill(!flexible || xy[0] === 0),
      })),
      { position: center, fixed },
    ],
    elements: [
      {
        nodes: [0, 1, 2, 3],
        young: 60000,
        poisson: 0.2,
        thickness: 0.05,
        density: 40,
        formulation: 'reissner',
      },
    ],
    sphereContact: { normalStiffness: 5000, spheres: [{ node: 4, radius: 0.025 }] },
  };
}
it('iterates a dynamic sphere against a plate to analytical force balance without counting rigid mass twice', () => {
  const w = blank(),
    s = createSpatialShell(input());
  const body = addBody(w, { type: 'dynamic', mass: 0.25, inertia, position: center });
  const c = createShellCoupling(w, s, [{ body, node: 4 }]);
  expect(s.mass[24]).toBe(0);
  const dt = 0.001;
  const result = stepCoupledShell(c, dt);
  const exact = 10 / (1 + (5000 * dt * dt) / 0.25);
  expect(result.iterations).toBeGreaterThan(1);
  expect(result.loads[0]!.force[2]).toBeCloseTo(exact, 5);
  expect(getLinearVelocity(w, body)[2]).toBeCloseTo((dt * exact) / 0.25, 7);
  expect(s.displacement[14]! + center[2]!).toBeCloseTo(getPosition(w, body)[2]!, 9);
  expect(s.reaction[26]).toBeCloseTo(-exact, 5);
  expect([s.time, w.time, w.steps]).toEqual([dt, dt, 1]);
});

it('matches the monolithic six-DOF sphere on a bending shell across a sequence of impacts', () => {
  const w = blank(),
    p = input(true),
    s = createSparseSpatialShell(p),
    dt = 0.0005;
  const v = [0, 0, -0.5];
  const body = addBody(w, {
    type: 'dynamic',
    mass: 0.25,
    inertia,
    position: center,
    linearVelocity: v,
  });
  const c = createShellCoupling(w, s, [{ body, node: 4 }]);
  const reference = createSpatialShell({
    ...p,
    nodes: [...p.nodes.slice(0, 4), { position: center, mass: 0.25 }],
  });
  reference.velocity.set(v, 24);
  let error = 0;
  for (let i = 0; i < 30; i++) {
    stepSpatialShell(reference, dt);
    stepCoupledShell(c, dt);
    error = Math.max(
      error,
      ...Array.from(reference.displacement, (x, j) => Math.abs(x - s.displacement[j]!))
    );
  }
  expect(error).toBeLessThan(1e-9);
  expect(s.displacement[5]).toBeLessThan(-0.001);
}, 60000);

it('transfers tangential and offset loads from multiple probes without applying them twice', () => {
  const w = blank(),
    p = input();
  const s = createSpatialShell({
    ...p,
    nodes: [...p.nodes, { position: [0.82, 0.38, 0.048], fixed }],
    sphereContact: {
      normalStiffness: 5000,
      shearStiffness: 2500,
      friction: 0.4,
      spheres: [
        { node: 4, radius: 0.025 },
        { node: 5, radius: 0.025 },
      ],
    },
  });
  const body = addBody(w, {
    type: 'dynamic',
    position: [0.7, 0.38, 0.048],
    linearVelocity: [0.2, 0, 0],
    mass: 1,
    inertia: [1, 1, 1],
  });
  const c = createShellCoupling(w, s, [
    { body, node: 4 },
    { body, node: 5 },
  ]);
  const dt = 0.001,
    report = stepCoupledShell(c, dt);
  expect(report.loads).toHaveLength(1);
  const [{ force, torque }] = report.loads as [(typeof report.loads)[number]];
  expect(force[0]).toBeLessThan(-0.9);
  expect(torque[1]).toBeLessThan(-1);
  const v = getLinearVelocity(w, body),
    spin = getAngularVelocity(w, body);
  expect(v[0]).toBeCloseTo(0.2 + dt * force[0]!, 7);
  expect(v[2]).toBeCloseTo(dt * force[2]!, 7);
  expect(spin[1]).toBeCloseTo(dt * torque[1]!, 7);
});
it('uses moving targets, excludes disabled probes and rejects stale handles', () => {
  const w = blank(),
    s = createSpatialShell(input());
  const body = addBody(w, { type: 'kinematic-position', position: center });
  const c = createShellCoupling(w, s, [{ body, node: 4 }]);
  setKinematicTarget(w, body, [0.72, 0.38, 0.047]);
  expect(stepCoupledShell(c, 0.01).loads[0]!.force[2]).toBeCloseTo(15, 7);
  setBodyEnabled(w, body, false);
  expect(stepCoupledShell(c, 0.01).loads[0]!.force).toEqual([0, 0, 0]);
  expect(s.lastSphereContact!.points).toHaveLength(0);
  removeBody(w, body);
  const before = checksum(w),
    state = structuredClone(s);
  expect(() => stepCoupledShell(c, 0.01)).toThrow();
  expect(checksum(w)).toBe(before);
  expect(s).toEqual(state);
});

it('preserves both systems on nonconvergence and a swept crossing, retaining pending loads and targets', () => {
  const w = blank(),
    s = createSpatialShell(input());
  const body = addBody(w, { type: 'dynamic', mass: 0.25, position: center, inertia });
  const c = createShellCoupling(w, s, [{ body, node: 4 }]);
  const support = addBody(w, { type: 'kinematic-position' });
  setKinematicTarget(w, support, [1, 2, 3]);
  applyForce(w, body, [2, 0, 0]);
  const before = checksum(w),
    state = structuredClone(s);
  expect(() => stepCoupledShell(c, 0.001, { maxIterations: 1 })).toThrow(/converge/);
  expect(checksum(w)).toBe(before);
  expect(s).toEqual(state);
  stepCoupledShell(c, 0.001);
  expect(getLinearVelocity(w, body)[0]).toBeCloseTo(0.008, 8);
  expect(getPosition(w, support)).toEqual([1, 2, 3]);
  const shell = createSpatialShell(input());
  const moving = createShellCoupling(w, shell, [{ body: support, node: 4 }]);
  setKinematicTarget(w, support, [1, 2, 2.8]);
  const checksum2 = checksum(w),
    state2 = structuredClone(shell);
  expect(() => stepCoupledShell(moving, 0.001)).toThrow(/swept/);
  expect(checksum(w)).toBe(checksum2);
  expect(shell).toEqual(state2);
});

it('validates bindings and rejects unsupported controls before stepping', () => {
  const w = blank(),
    p = input(),
    s = createSpatialShell(p);
  const body = addBody(w, { type: 'static' });
  const reference = createSpatialShell({
    ...p,
    nodes: [...p.nodes.slice(0, 4), { position: center, mass: 0.25 }],
  });
  const node = { body, node: 4 };
  expect(() => createShellCoupling(w, s, [node, node])).toThrow();
  expect(() => createShellCoupling(w, reference, [node])).toThrow();
  expect(() => createShellCoupling(w, s, [{ body, node: 0 }])).toThrow();
  const c = createShellCoupling(w, s, [node]);
  expect(() => stepCoupledShell(c, 0.001, { relaxation: 1.2 })).toThrow();
  expect(() => stepCoupledShell(c, 0.001, { newton: { linear: {} } })).toThrow();
  expect(stepCoupledShell(c, 0.001).iterations).toBe(1);
});

it('rotates an offset probe across principal branch cuts and rejects ambiguous half turns', () => {
  const world = blank(),
    shell = createSpatialShell(input());
  const position = [0.62, 0.38, 0.048],
    body = addBody(world, { type: 'kinematic-position', position });
  const coupling = createShellCoupling(world, shell, [{ node: 4, body }]);
  for (let i = 1; i <= 8; i++) {
    const angle = (Math.PI * i) / 3;
    setKinematicTarget(world, body, position, [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)]);
    const r = stepCoupledShell(coupling, 0.1);
    expect(shell.displacement[12]).toBeCloseTo(0.1 * (Math.cos(angle) - 1), 10);
    expect(shell.displacement[13]).toBeCloseTo(0.1 * Math.sin(angle), 10);
    expect(shell.velocity[29]).toBeCloseTo(Math.PI / 0.3, 10);
    expect(r.loads[0]!.torque[1]).toBeCloseTo(-Math.cos(angle), 10);
  }
  const half = (11 * Math.PI) / 6;
  setKinematicTarget(world, body, position, [Math.cos(half), 0, 0, Math.sin(half)]);
  const before = checksum(world),
    state = structuredClone(shell);
  expect(() => stepCoupledShell(coupling, 0.1)).toThrow(/angular step/);
  expect(checksum(world)).toBe(before);
  expect(shell).toEqual(state);
});

it('conserves linear momentum under friction with a free plate and a dynamic body', () => {
  const p = input();
  const shell = createSpatialShell({
    ...p,
    nodes: [...p.nodes.slice(0, 4).map((n) => ({ position: n.position })), p.nodes[4]!],
    sphereContact: { ...p.sphereContact!, friction: 0.5, shearStiffness: 5000, normalDamping: 10 },
  });
  const world = blank(),
    v = [0.4, 0.1, -0.3];
  const body = addBody(world, {
    type: 'dynamic',
    position: center,
    mass: 0.25,
    inertia,
    linearVelocity: v,
  });
  const coupling = createShellCoupling(world, shell, [{ node: 4, body }]);
  for (let i = 0; i < 8; i++) {
    const r = stepCoupledShell(coupling, 0.0005);
    expect(r.loads[0]!.force[0]).toBeLessThan(0);
    for (let j = 0; j < 3; j++) {
      const transferred = [0, 1, 2, 3].reduce(
        (sum, i) => sum + shell.mass[6 * i + j]! * shell.velocity[6 * i + j]!,
        0
      );
      const delta = 0.25 * (getLinearVelocity(world, body)[j]! - v[j]!);
      expect(Math.abs(transferred + delta)).toBeLessThan(1e-8);
    }
  }
  expect(getAngularVelocity(world, body)[1]).toBeGreaterThan(0);
}, 30000);
