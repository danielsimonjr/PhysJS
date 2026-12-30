import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  applyForce,
  applyTorque,
  getPosition,
  getLinearVelocity,
  getAngularVelocity,
  setKinematicTarget,
  setBodyEnabled,
  createWasmStepper,
  createAncfShell,
  createSparseAncfShell,
  ancfShellResultant,
  createAncfShellCoupling,
  stepCoupledAncfShell,
  stepAdaptiveCoupledAncfShell,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
  AncfShellImpactError,
  type AncfShellOptions,
  type AncfShellNode,
  type AncfShellElement,
  type AncfShellImpactReport,
  type AncfShellImpactOptions,
} from '../src/index';
const radius = 0.025,
  mass = 0.25,
  K = 62500,
  T = 0.026;
const Z = [0, 0, 1],
  Y = [0, 1, 0],
  zero = [0, 0, 0];
const blank = () => createWorld({ dims: 3, gravity: zero, solver: { sleeping: false } });
const wasm = createWasmStepper();
const err = (a: readonly number[], b: readonly number[] = zero) =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));
function input(shape = 0, center = [0, 0, 0.08]): AncfShellOptions {
  const nodes: AncfShellNode[] = [],
    elements: AncfShellElement[] = [];
  function panel(X: number[], N: number[], drop: number) {
    const ids = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].map(([u, v]) => {
      const position = X.map(
        (a, j) => a * (u! - 0.32) + Y[j]! * (v! - 0.35) - N[j]! * 0.05 + Z[j]! * (0.05 - drop)
      );
      return (
        nodes.push({
          position,
          gradientX: X,
          gradientY: Y,
          gradientZ: N,
          fixed: Array<boolean>(12).fill(shape !== 3),
        }) - 1
      );
    });
    elements.push({
      nodes: ids,
      lengthX: 1,
      lengthY: 1,
      formulation: 'chrono-10',
      layers: [{ thickness: 0.05, density: 1000, young: 6e6, poisson: 0.2 }],
    });
  }
  if (shape === 0 || shape === 3) panel([1, 0, 0], Z, 0);
  else {
    panel([0.8, 0, -0.6], [0.6, 0, 0.8], 0);
    panel([0.8, 0, 0.6], [-0.6, 0, 0.8], shape === 2 ? 0.004 : 0);
  }
  return {
    nodes,
    elements,
    sphereContact: {
      surface: 'triangles',
      normalStiffness: K,
      spheres: [{ center, radius, patches: 'connected' }],
    },
  };
}
function launch(shape = 0, dense = false) {
  const world = blank(),
    options = input(shape);
  const shell = dense ? createAncfShell(options) : createSparseAncfShell(options);
  const body = addBody(world, {
    type: 'dynamic',
    mass,
    inertia: Array(3).fill(0.4 * mass * radius ** 2),
    position: [0, 0, 0.08],
    linearVelocity: [0, 0, -6],
  });
  const c = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
  return { world, shell, body, c, options };
}
const samples = readFileSync(
  new URL('fixtures/chrono-3443-world-impact.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const strict: AncfShellImpactOptions = {
  forceTolerance: 1e-8,
  relativeTolerance: 1e-8,
  torqueTolerance: 1e-9,
  newton: { absoluteTolerance: 1e-7 },
};
function verify(r: AncfShellImpactReport, shape: number, h: number) {
  const row = samples.find((r) => r[0] === shape)!;
  expect(r.maxContacts).toBe(row[3]!);
  expect(r.sweepFailures).toBeGreaterThan(0);
  expect(r.accepted).toBe(r.steps.length);
  expect(r.steps.reduce((a, b) => a + b, 0)).toBeCloseTo(T, 12);
  expect(r.last.points).toHaveLength(0);
  expect(r.events).toHaveLength(r.maxContacts * 2);
  expect(r.patches).toHaveLength(r.maxContacts);
  for (const event of r.events) {
    expect(event.upper - event.lower).toBeLessThanOrEqual(h / 16 + 1e-15);
    const col = 17 + event.point.patch! * 7 + Number(event.type === 'end');
    expect(Math.abs(event.upper - row[col]!)).toBeLessThan(0.0001);
  }
  expect(r.events[0]!.lower).toBeLessThanOrEqual(0.005);
  expect(r.events[0]!.upper).toBeGreaterThanOrEqual(0.005);
  const J = r.bodies[0]!;
  const sum = r.patches.reduce((v, p) => v.map((x, i) => x + p.linear[i]!), [0, 0, 0]);
  expect(err(sum, J.linear)).toBeLessThan(1e-11);
  expect(err(J.spin)).toBeLessThan(1e-12);
  expect(Math.abs(J.peakForce - row[4]!)).toBeLessThan(90);
  return { force: Math.abs(row[4]! - J.peakForce), impulse: err(J.linear, row.slice(12, 15)) };
}
it('localizes entry and release inside one rejected sweep and converges to the elastic plane rebound', () => {
  let prior = { force: 100, impulse: 0.3 };
  for (const rate of [1, 2]) {
    const { world, shell, body, c } = launch(0, rate === 1);
    expect(() => stepCoupledAncfShell(c, T)).toThrow(/swept/);
    const h = 0.00025 / rate;
    const r = stepAdaptiveCoupledAncfShell(c, T, {
      ...strict,
      contactStep: h,
      eventTolerance: h / 16,
      ...(rate === 2 && { advance: wasm }),
    });
    const e = verify(r, 0, h);
    expect(e.force).toBeLessThan(prior.force * 0.8);
    expect(e.impulse).toBeLessThan(prior.impulse * (rate === 1 ? 1 : 0.65));
    prior = e;
    expect(world.steps).toBe(r.accepted);
    expect([world.time, shell.time]).toEqual([T, T]);
    const v = getLinearVelocity(world, body)[2]!;
    expect(mass * (v + 6)).toBeCloseTo(r.bodies[0]!.linear[2]!, 7);
    expect(v).toBeLessThan(6);
    expect(v).toBeGreaterThan(4.9);
    expect(Math.abs(r.events[1]!.upper - (0.005 + Math.PI / 500))).toBeLessThan(0.00004);
    expect(r.patches[0]!.peakDepth * K).toBeCloseTo(r.bodies[0]!.peakForce, 8);
  }
}, 30000);
it('retains simultaneous V reactions and locates a delayed second impact while the first patch stays active', () => {
  for (const shape of [1, 2]) {
    const { c, world, body } = launch(shape);
    const h = 0.00025;
    const r = stepAdaptiveCoupledAncfShell(c, T, {
      ...strict,
      advance: wasm,
      contactStep: h,
      eventTolerance: h / 16,
    });
    const e = verify(r, shape, h);
    expect(e.impulse).toBeLessThan(0.32);
    expect(r.events.map((x) => x.type)).toEqual(['begin', 'begin', 'end', 'end']);
    const v = getLinearVelocity(world, body);
    expect(mass * v[0]!).toBeCloseTo(r.bodies[0]!.linear[0]!, 7);
    if (shape === 1) {
      expect(r.events[1]!.upper).toBe(r.events[0]!.upper);
      expect(r.events[2]!.upper).toBe(r.events[3]!.upper);
      expect(r.patches[0]!.normalImpulse).toBeCloseTo(r.patches[1]!.normalImpulse, 8);
      expect(v[0]).toBeCloseTo(0, 8);
      const omega = 500 * Math.sqrt(2) * 0.8;
      expect(Math.abs(r.events[2]!.upper - (0.005 + Math.PI / omega))).toBeLessThan(0.00007);
    } else {
      expect(r.events[1]!.lower).toBeGreaterThan(0.0056);
      expect(r.events[1]!.upper).toBeLessThan(0.00575);
      expect(v[0]).toBeGreaterThan(0.6);
    }
  }
}, 30000);
it('recovers a rotating tool that crosses the active surface twice while both endpoints and chord are clear', () => {
  const arm = 0.1,
    height = 0.14,
    dt = 0.02;
  const world = blank(),
    position = [0, 0, height];
  const body = addBody(world, { type: 'kinematic-position', position });
  const shell = createAncfShell(input(0, [(-Math.sqrt(3) * arm) / 2, 0, height - arm / 2]));
  const c = createAncfShellCoupling(world, shell, [{ sphere: 0, body }]);
  setKinematicTarget(world, body, position, [0.5, 0, -Math.sqrt(3) / 2, 0]);
  const before = snapshotAncfShellCoupling(c);
  expect(() => stepCoupledAncfShell(c, dt)).toThrow(/swept/);
  const saved = restoreAncfShellCoupling(
    blank(),
    createAncfShell(input(0, [(-Math.sqrt(3) * arm) / 2, 0, height - arm / 2])),
    before
  );
  const options = { contactStep: 0.000125, eventTolerance: 1e-6 };
  const coarse = stepAdaptiveCoupledAncfShell(
    restoreAncfShellCoupling(
      blank(),
      createAncfShell(input(0, [(-Math.sqrt(3) * arm) / 2, 0, height - arm / 2])),
      before
    ),
    dt,
    { ...options, contactStep: 2 * options.contactStep }
  );
  const r = stepAdaptiveCoupledAncfShell(c, dt, options);
  const replay = stepAdaptiveCoupledAncfShell(saved, dt, { ...options, advance: wasm });
  expect(replay).toEqual(r);
  expect(new Uint8Array(snapshotAncfShellCoupling(saved))).toEqual(
    new Uint8Array(snapshotAncfShellCoupling(c))
  );
  const omega = (2 * Math.PI) / 3 / dt,
    angle = Math.acos(0.9);
  expect(r.events.map((e) => e.type)).toEqual(['begin', 'end']);
  for (const [i, event] of r.events.entries()) {
    const exact = 0.5 * dt + ((i ? 1 : -1) * angle) / omega;
    expect(event.lower).toBeLessThanOrEqual(exact);
    expect(event.upper).toBeGreaterThanOrEqual(exact);
    expect(event.upper - event.lower).toBeLessThanOrEqual(options.eventTolerance);
  }
  const impulse = ((2 * K * arm) / omega) * (Math.sin(angle) - angle * 0.9);
  const impulseError = Math.abs(r.bodies[0]!.linear[2]! - impulse);
  expect(impulseError).toBeLessThan(Math.abs(coarse.bodies[0]!.linear[2]! - impulse) / 2);
  expect(impulseError).toBeLessThan(0.004);
  expect(Math.abs(r.bodies[0]!.spin[1]!)).toBeLessThan(0.001);
  expect(r.patches[0]!.peakDepth).toBeCloseTo(0.01, 4);
  expect(getPosition(world, body)).toEqual(position);
  expect(getAngularVelocity(world, body)).toEqual(zero);
}, 30000);
it('retains applied forces and torques through retries, interpolates moving support coordinates and integrates contact losses', () => {
  const world = blank(),
    position = [0, 0, 0.047];
  const body = addBody(world, { type: 'kinematic-position', position });
  const free = addBody(world, { type: 'dynamic', mass: 2, inertia: [0.5, 0.5, 0.5] });
  const s = input(0, position);
  const shell = createSparseAncfShell({
    ...s,
    sphereContact: { ...s.sphereContact!, friction: 0.22, shearDamping: 4, normalDamping: 5 },
  });
  const c = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
  const dt = 0.01;
  applyForce(world, free, [2, 0, 0]);
  applyTorque(world, free, [0, 1, 0]);
  setKinematicTarget(world, body, [0.01, 0, 0.047]);
  for (let i = 0; i < 4; i++) shell.prescribed[12 * i + 2] = 0.001;
  const r = stepAdaptiveCoupledAncfShell(c, dt, {
    contactStep: 0.01,
    maxDepthChange: 0.00013,
    advance: wasm,
  });
  expect(r.rejected).toBeGreaterThan(0);
  expect(r.events).toEqual([]);
  expect(r.steps.every((h) => h <= 0.0013)).toBe(true);
  expect(r.frictionLoss).toBeCloseTo(4 * dt, 10);
  expect(r.dampingLoss).toBeCloseTo(5 * 0.1 ** 2 * dt, 10);
  expect(r.bodies[0]!.linear[0]).toBeCloseTo(-4 * dt, 10);
  expect(r.bodies[0]!.spin[1]).toBeCloseTo(4 * radius * dt, 10);
  let time = 0,
    normal = 0;
  for (const h of r.steps) {
    time += h;
    normal += h * (K * (0.003 + 0.1 * time) + 5 * 0.1);
  }
  expect(r.patches[0]!.normalImpulse).toBeCloseTo(normal, 10);
  expect(getPosition(world, body)).toEqual([0.01, 0, 0.047]);
  expect(getLinearVelocity(world, free)[0]).toBeCloseTo(0.01, 12);
  expect(getAngularVelocity(world, free)[1]).toBeCloseTo(0.02, 12);
  expect(shell.velocity[2]).toBeCloseTo(0.1, 12);
  expect(shell.displacement[2]).toBe(0.001);
  expect(shell.prescribed[2]).toBe(0.001);
  expect(world.bodies.fields.torque.every((x) => !x)).toEqual(true);
  expect(world.bodies.fields.force.every((x) => !x)).toEqual(true);
}, 30000);
it('rolls the complete interval back after private progress and preserves pending disabled targets', () => {
  const { c, world, shell, body } = launch();
  const tool = addBody(world, { type: 'kinematic-position' });
  applyForce(world, body, [0, 0, 0.01]);
  setKinematicTarget(world, tool, [1, 2, 3]);
  shell.followerPressure[0] = 10;
  shell.load[2] = 0.5;
  const state = new Uint8Array(snapshotAncfShellCoupling(c));
  let error: unknown;
  try {
    stepAdaptiveCoupledAncfShell(c, T, { maxStep: 0.001, maxAttempts: 3 });
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(AncfShellImpactError);
  const failure = error as AncfShellImpactError;
  expect(failure.accepted).toBe(3);
  expect(failure.elapsed).toBeCloseTo(0.003, 12);
  expect(failure.reason).toBe('attempt-limit');
  expect(new Uint8Array(snapshotAncfShellCoupling(c))).toEqual(state);
  expect(() =>
    stepAdaptiveCoupledAncfShell(c, T, {
      eventTolerance: 0.0001,
      minStep: 0.0001,
      maxDepthChange: 1e-8,
    })
  ).toThrow(/minimum-step/);
  expect(new Uint8Array(snapshotAncfShellCoupling(c))).toEqual(state);
  setBodyEnabled(world, tool, false);
  setBodyEnabled(world, body, false);
  const r = stepAdaptiveCoupledAncfShell(c, T, { maxStep: T / 2 });
  expect(r.accepted).toBe(2);
  expect(r.maxContacts).toBe(0);
  expect(r.bodies[0]!.linear).toEqual(zero);
  expect(getPosition(world, tool)).toEqual(zero);
  expect(shell.previousFollowerPressure[0]).toBe(10);
  expect(shell.previousLoad[2]).toBe(0.5);
  setBodyEnabled(world, tool, true);
  stepAdaptiveCoupledAncfShell(c, T);
  expect(getPosition(world, tool)).toEqual([1, 2, 3]);
}, 30000);
it('preserves the impulse of a free consistent-mass panel during adaptive contact', () => {
  const { c, world, shell, body } = launch(3);
  const r = stepAdaptiveCoupledAncfShell(c, 0.0054, {
    contactStep: 0.0002,
    eventTolerance: 0.000025,
    newton: { absoluteTolerance: 1e-7 },
  });
  expect(r.events).toHaveLength(1);
  expect(r.events[0]!.type).toBe('begin');
  expect(r.last.points).toHaveLength(1);
  const transfer = ancfShellResultant(
    shell,
    Float64Array.from(shell.massMatrix.matvec(Array.from(shell.velocity)))
  );
  expect(
    err(
      transfer.force,
      r.bodies[0]!.linear.map((x) => -x)
    )
  ).toBeLessThan(1e-8);
  expect(
    err(
      r.bodies[0]!.linear,
      getLinearVelocity(world, body).map((v, i) => mass * (v + (i === 2 ? 6 : 0)))
    )
  ).toBeLessThan(1e-7);
}, 30000);
it('rejects unsupported shear memory, ambiguous half turns, invalid controls and clocks that cannot advance', () => {
  const w = blank(),
    body = addBody(w, { type: 'kinematic-position', position: [0, 0, 0.08] });
  const s = input();
  const c = createAncfShellCoupling(w, createAncfShell(s), [{ sphere: 0, body }]);
  for (const o of [
    { contactStep: 0 },
    { eventTolerance: NaN },
    { minStep: T },
    { maxStep: Infinity },
    { maxAttempts: 1.5 },
    { maxDepthChange: -1 },
  ])
    expect(() => stepAdaptiveCoupledAncfShell(c, T, o)).toThrow();
  const other = createAncfShellCoupling(
    w,
    createAncfShell({
      ...s,
      sphereContact: { ...s.sphereContact!, friction: 0.22, shearStiffness: 4 },
    }),
    c.bindings.map(({ body, sphere }) => ({ body, sphere }))
  );
  expect(() => stepAdaptiveCoupledAncfShell(other, T)).toThrow(/shearDamping/);
  setKinematicTarget(w, body, [0, 0, 0.08], [0, 0, 1, 0]);
  expect(() => stepAdaptiveCoupledAncfShell(c, T)).toThrow(/half turn/);
  setKinematicTarget(w, body, [0, 0, 0.08]);
  w.time = 1e16;
  expect(() => stepAdaptiveCoupledAncfShell(c, T)).toThrow(/no-progress/);
});
it('tries the minimum step when halving would pass below a feasible subdivision', () => {
  const world = blank(),
    position = [0, 0, 0.047];
  const body = addBody(world, { type: 'kinematic-position', position });
  const shell = createAncfShell(input(0, position));
  const c = createAncfShellCoupling(world, shell, [{ body, sphere: 0 }]);
  setKinematicTarget(world, body, [0, 0, 0.044]);
  const options = {
    contactStep: 0.0015,
    eventTolerance: 0.001,
    minStep: 0.001,
    maxDepthChange: 0.0011,
  };
  const r = stepAdaptiveCoupledAncfShell(c, 0.003, options);
  expect(r.steps).toEqual([0.001, 0.001, 0.001]);
  expect(r.rejected).toBe(1);
  expect(r.last.points[0]!.depth).toBeCloseTo(0.006, 12);
  setKinematicTarget(world, body, [0, 0, 0.04]);
  const saved = new Uint8Array(snapshotAncfShellCoupling(c));
  expect(() => stepAdaptiveCoupledAncfShell(c, 0.001, options)).toThrow(/minimum-step/);
  expect(new Uint8Array(snapshotAncfShellCoupling(c))).toEqual(saved);
});
it('retains rigid pair impulse and contact caches when the shell triggers subdivision', () => {
  const world = createWorld({
    dims: 3,
    gravity: zero,
    solver: { sleeping: false, contactStiffness: K, contactDamping: 0, contactMargin: 0 },
  });
  const centers = [
    [0, 0, 0.0504],
    [0, 0, 0.099],
  ];
  const bodies = centers.map((position, i) => {
    const b = addBody(world, {
      type: 'dynamic',
      position,
      linearVelocity: [0, 0, i ? -1.3 : -0.75],
    });
    addCollider(world, b, {
      shape: { type: 'sphere', radius },
      density: mass / ((4 * Math.PI * radius ** 3) / 3),
      friction: 0,
      restitution: 0,
    });
    return b;
  });
  const s = input();
  const options = {
    ...s,
    sphereContact: { ...s.sphereContact!, spheres: centers.map((center) => ({ center, radius })) },
  };
  const c = createAncfShellCoupling(
    world,
    createAncfShell(options),
    bodies.map((body, sphere) => ({ body, sphere }))
  );
  const restored = restoreAncfShellCoupling(
    blank(),
    createAncfShell(options),
    snapshotAncfShellCoupling(c)
  );
  const r = stepAdaptiveCoupledAncfShell(c, 0.0012, {
    advance: wasm,
    contactStep: 0.0002,
    eventTolerance: 1e-5,
  });
  expect(r.events.map((e) => [e.type, e.point.sphere])).toEqual([['begin', 0]]);
  expect(r.bodies[1]!.linear).toEqual(zero);
  const sum = bodies.reduce((v, b) => v + getLinearVelocity(world, b)[2]!, 0);
  expect(mass * (sum + 2.05)).toBeCloseTo(r.bodies[0]!.linear[2]!, 7);
  expect(getLinearVelocity(world, bodies[1]!)[2]).toBeGreaterThan(-1.3);
  for (const h of r.steps) stepCoupledAncfShell(restored, h);
  expect(restored.shell.velocity).toEqual(c.shell.velocity);
  for (const b of bodies)
    expect(getLinearVelocity(restored.world, b)).toEqual(getLinearVelocity(world, b));
  expect(restored.world.solver.manifolds).toEqual(world.solver.manifolds);
}, 30000);
