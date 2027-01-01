import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  applyForce,
  applyTorque,
  checksum,
  createWorld,
  createWasmStepper,
  step,
  getLinearVelocity,
  getAngularVelocity,
  getPosition,
  getMass,
  setBodyEnabled,
  setKinematicTarget,
  removeBody,
  createAncfShell,
  createSparseAncfShell,
  stepAncfShell,
  ancfShellResultant,
  createAncfShellCoupling,
  stepCoupledAncfShell,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
  sparseAncfShellResponse,
  serializeContinuum,
  loadContinuum,
  type AncfShellSphere,
  type AncfShellOptions,
  type AncfShellCouplingOptions,
} from '../src/index';

const mass = 0.25,
  radius = 0.025,
  k = 5000,
  I = 0.4 * mass * radius ** 2;
const center = [0.37, 0.32, 0.047],
  inertia = [I, I, I],
  zero = [0, 0, 0];
const wasm = createWasmStepper();
const strict: AncfShellCouplingOptions = {
  relativeTolerance: 1e-10,
  forceTolerance: 1e-9,
  torqueTolerance: 1e-11,
};
const blank = () =>
  createWorld({
    dims: 3,
    gravity: zero,
    solver: { sleeping: false, contactStiffness: k, contactDamping: 0, contactMargin: 0 },
  });
const error = (x: ArrayLike<number>, y: ArrayLike<number> = zero) =>
  Math.max(...Array.from(x, (v, j) => Math.abs(v - y[j]!)));
function input(
  spheres: AncfShellSphere[] = [{ center, radius }],
  free = false,
  friction = false
): AncfShellOptions {
  return {
    nodes: (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(([x, y]) => ({
      position: [x, y, 0],
      gradientX: [1, 0, 0],
      gradientY: [0, 1, 0],
      gradientZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(!free),
    })),
    elements: [
      {
        nodes: [0, 1, 2, 3],
        lengthX: 1,
        lengthY: 1,
        formulation: 'chrono-10',
        layers: [{ thickness: 0.05, density: 40, young: 60000, poisson: 0.2 }],
      },
    ],
    sphereContact: {
      spheres,
      surface: 'triangles',
      normalStiffness: k,
      ...(friction ? { friction: 0.22, shearDamping: 4 } : {}),
    },
  };
}
function stack(free = false) {
  const world = blank(),
    centers = [center, [0.37, 0.32, 0.095]];
  const bodies = centers.map((position, i) => {
    const body = addBody(world, {
      type: 'dynamic',
      position,
      linearVelocity: [0, 0, i ? -0.75 : -0.3],
    });
    addCollider(world, body, {
      shape: { type: 'sphere', radius },
      density: mass / ((4 * Math.PI * radius ** 3) / 3),
      friction: 0,
      restitution: 0,
    });
    return body;
  });
  const options = input(
    centers.map((center) => ({ center, radius })),
    free
  );
  const shell = createSparseAncfShell(options);
  const coupling = createAncfShellCoupling(
    world,
    shell,
    bodies.map((body, sphere) => ({ body, sphere }))
  );
  return { world, bodies, shell, coupling, options };
}
it('matches the implicit contact oscillator and its exact backward-Euler energy loss', () => {
  const dt = 0.001;
  for (const advance of [step, wasm]) {
    const shell = createAncfShell(input()),
      world = blank();
    const b = addBody(world, { type: 'dynamic', position: center, inertia, mass });
    const c = createAncfShellCoupling(world, shell, [{ body: b, sphere: 0 }]);
    const report = stepCoupledAncfShell(c, dt, { ...strict, advance });
    const ratio = 1 / (1 + (dt ** 2 * k) / mass);
    const exact = k * 0.003 * ratio;
    expect(shell.totalMass).toBeCloseTo(2, 12);
    expect(report.iterations).toBeGreaterThan(1);
    expect(report.loads[0]!.force[2]).toBeCloseTo(exact, 8);
    expect(shell.reaction[50]).toBeCloseTo(-exact, 8);
    const speed = getLinearVelocity(world, b)[2]!;
    expect(speed).toBeCloseTo((dt * exact) / mass, 10);
    expect(report.pressureEnergy + 0.5 * mass * speed ** 2).toBeCloseTo(
      0.5 * k * 0.003 ** 2 * ratio,
      11
    );
    expect([world.steps, world.time, shell.time]).toEqual([1, dt, dt]);
  }
}, 30000);
it('resolves a compliant rigid sphere pair and the plate in one coupled implicit step', () => {
  const h = 0.0005,
    a = (h * h * k) / mass;
  // Matrix [1+2a,-a; -a,1+a] on the two vertical velocities.
  const f1 = -0.3 + ((h * k) / mass) * (0.003 - 0.002),
    f2 = -0.75 + ((h * k) / mass) * 0.002;
  const det = (1 + 2 * a) * (1 + a) - a * a;
  const expected = [((1 + a) * f1 + a * f2) / det, ((1 + 2 * a) * f2 + a * f1) / det];
  for (const advance of [step, wasm]) {
    const { world, bodies, coupling } = stack();
    const r = stepCoupledAncfShell(coupling, h, { advance, ...strict });
    const v = bodies.map((b) => getLinearVelocity(world, b)[2]!);
    expect(getMass(world, bodies[0]!)).toBeCloseTo(mass, 12);
    expect(error(v, expected)).toBeLessThan(1e-9);
    expect(r.points.map((p) => p.sphere)).toEqual([0]);
    expect(r.loads[1]!.force).toEqual(zero);
    expect(mass * (v[0]! + v[1]! + 1.05)).toBeCloseTo(h * r.loads[0]!.force[2]!, 9);
  }
}, 30000);
it('matches the fully coupled shell sphere solve with friction and conserves linear impulse', () => {
  const h = 0.00035;
  const v = [0.35, -0.2, -0.3],
    w = [1, -3, 2];
  const world = blank(),
    b = addBody(world, {
      type: 'dynamic',
      position: center,
      mass,
      inertia,
      linearVelocity: v,
      angularVelocity: w,
    });
  const s = createSparseAncfShell(input(undefined, true, true));
  const c = createAncfShellCoupling(world, s, [{ sphere: 0, body: b }]);
  const d = createAncfShell(
    input([{ center, radius, mass, velocity: v, angularVelocity: w }], true, true)
  );
  for (let n = 0; n < 3; n++) {
    const r = stepCoupledAncfShell(c, h, { ...strict, advance: wasm });
    stepAncfShell(d, h);
    expect(r.frictionPower).toBeGreaterThan(0);
    expect(error(s.displacement, d.displacement)).toBeLessThan(1e-10);
    expect(error(s.velocity, d.velocity)).toBeLessThan(1e-7);
    const P = ancfShellResultant(s, Float64Array.from(s.massMatrix.matvec(Array.from(s.velocity))));
    const rigid = getLinearVelocity(world, b);
    expect(
      error(
        P.force,
        rigid.map((x, i) => mass * (v[i]! - x))
      )
    ).toBeLessThan(1e-9);
    expect(error(getAngularVelocity(world, b), s.velocity.slice(51))).toBeLessThan(1e-9);
  }
}, 30000);
it('uses the endpoint velocity and correct lever arm on two offset kinematic probes', () => {
  const w = blank();
  const position = [0.5, 0.35, 0.047];
  const b = addBody(w, { type: 'kinematic-position', position });
  const s = createAncfShell(
    input(
      [0.05, 0.1].map((x) => ({ center: [0.5 + x, 0.35, 0.047], radius })),
      false,
      true
    )
  );
  const c = createAncfShellCoupling(w, s, [
    { sphere: 0, body: b },
    { sphere: 1, body: b },
  ]);
  const h = 0.2;
  for (let j = 1; j <= 5; j++) {
    setKinematicTarget(w, b, position, [
      Math.cos((j * Math.PI) / 4),
      0,
      0,
      Math.sin((j * Math.PI) / 4),
    ]);
    const result = stepCoupledAncfShell(c, h);
    const [load] = result.loads;
    expect(result.loads).toHaveLength(1);
    expect(result.points).toHaveLength(2);
    expect(result.iterations).toBe(1);
    const omega = (0.5 * Math.PI) / h;
    expect(s.velocity[53]).toBeCloseTo(omega, 9);
    expect(load!.force[2]).toBeCloseTo(30, 8);
    expect(load!.torque[2]).toBeCloseTo(-4 * omega * (0.05 ** 2 + 0.1 ** 2), 9);
    expect(result.frictionPower).toBeCloseTo(-omega * load!.torque[2]!, 9);
    expect(result.points[1]!.slipSpeed).toBeCloseTo(omega * 0.1, 9);
    expect(getAngularVelocity(w, b)).toEqual(zero);
  }
}, 30000);
it('round trips rigid caches, pending forces, support targets and ANCF state across TS and WASM', () => {
  const { world, shell, coupling, bodies, options } = stack(true);
  const control = addBody(world, { type: 'kinematic-position' });
  stepCoupledAncfShell(coupling, 0.0004);
  const other = blank();
  const reloaded = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-ancf-shell', options }, 'yaml'),
    'yaml'
  );
  if (reloaded.type !== 'sparse-ancf-shell') throw Error(reloaded.type);
  applyForce(world, bodies[0]!, [0.2, 0.3, -0.1]);
  applyTorque(world, bodies[1]!, [0.001, 0, 0]);
  setKinematicTarget(world, control, [1, 2, 3]);
  shell.followerPressure[0] = 0.2;
  shell.load[2] = 0.05;
  const bytes = snapshotAncfShellCoupling(coupling);
  const restored = restoreAncfShellCoupling(other, reloaded, bytes);
  expect(new Uint8Array(snapshotAncfShellCoupling(restored))).toEqual(new Uint8Array(bytes));
  const ts = stepCoupledAncfShell(coupling, 0.0004);
  const native = stepCoupledAncfShell(restored, 0.0004, { advance: wasm });
  expect(native).toEqual(ts);
  expect(checksum(other)).toBe(checksum(world));
  expect(getPosition(other, control)).toEqual([1, 2, 3]);
  expect(reloaded.previousFollowerPressure[0]).toBe(0.2);
  expect(reloaded.previousLoad[2]).toBe(0.05);
  const end = snapshotAncfShellCoupling(coupling);
  expect(new Uint8Array(snapshotAncfShellCoupling(restored))).toEqual(new Uint8Array(end));
  const dense = createAncfShell(options);
  const transferred = restoreAncfShellCoupling(blank(), dense, end);
  expect(transferred.shell.velocity).toEqual(shell.velocity);
  expect(transferred.bindings).toEqual(coupling.bindings);
  expect(() => restoreAncfShellCoupling(other, reloaded, bytes.slice(0, -6))).toThrow();
  expect(() => restoreAncfShellCoupling(other, createAncfShell(input()), end)).toThrow(
    /checkpoint/
  );
  expect(new Uint8Array(snapshotAncfShellCoupling(restored))).toEqual(new Uint8Array(end));
}, 30000);
it('rolls back failed trial loads, reactions, pending targets and clocks, and rejects stale handles', () => {
  const { world, bodies, coupling } = stack();
  const support = addBody(world, { type: 'kinematic-position' });
  setKinematicTarget(world, support, [1, 2, 3]);
  applyForce(world, bodies[0]!, [0.1, 0.2, -0.1]);
  const initial = new Uint8Array(snapshotAncfShellCoupling(coupling));
  expect(() => stepCoupledAncfShell(coupling, 0.0005, { maxIterations: 1 })).toThrow(/converge/);
  expect(() => stepCoupledAncfShell(coupling, 0.0005, { advance: () => {} })).toThrow(/step/);
  expect(new Uint8Array(snapshotAncfShellCoupling(coupling))).toEqual(initial);
  setBodyEnabled(world, bodies[0]!, false);
  const paused = stepCoupledAncfShell(coupling, 0.0005);
  expect(paused.points).toHaveLength(0);
  expect(paused.loads[0]!.force).toEqual(zero);
  expect(getPosition(world, support)).toEqual([1, 2, 3]);
  removeBody(world, bodies[0]!);
  const before = checksum(world);
  expect(() => stepCoupledAncfShell(coupling, 0.0005)).toThrow(/not a live body in this world/);
  expect(checksum(world)).toBe(before);
}, 30000);
it('rejects ambiguous half turns and swept tunneling before consuming the motion target', () => {
  const s = createAncfShell(input([{ center: [0.37, 0.32, 0.08], radius }]));
  const w = blank(),
    body = addBody(w, { type: 'kinematic-position', position: [0.37, 0.32, 0.08] });
  const c = createAncfShellCoupling(w, s, [{ body, sphere: 0 }]);
  for (const [rotation, position, message] of [
    [[0, 1, 0, 0], [0.37, 0.32, 0.08], /angular step/],
    [[1, 0, 0, 0], [0.37, 0.32, -0.08], /swept/],
  ] as const) {
    setKinematicTarget(w, body, position, rotation);
    const before = checksum(w);
    expect(() => stepCoupledAncfShell(c, 0.001)).toThrow(message);
    expect(checksum(w)).toBe(before);
    expect(s.time).toBe(0);
  }
});
it('prevents double counting mass and loads, duplicate bindings and incompatible controls', () => {
  const w = blank(),
    body = addBody(w, { type: 'static' });
  const binding = { body, sphere: 0 },
    s = createAncfShell(input());
  const massive = createAncfShell(input([{ center, mass, radius }]));
  expect(() => createAncfShellCoupling(w, massive, [binding])).toThrow();
  expect(() => createAncfShellCoupling(w, s, [binding, binding])).toThrow();
  expect(() => createAncfShellCoupling(createWorld({ dims: 2 }), s, [binding])).toThrow();
  const c = createAncfShellCoupling(w, s, [binding]);
  expect(() => stepCoupledAncfShell(c, 0.0005, { newton: { linear: {} } })).toThrow();
  s.load[49] = 2;
  expect(() => stepCoupledAncfShell(c, 0.0005)).toThrow(/loads/);
  s.load[49] = 0;
  expect(stepCoupledAncfShell(c, 0.0005).loads[0]!.force[2]).toBeCloseTo(15, 9);
});

it('bounds the full orbit of an eccentric sphere when its endpoint chord misses the panel', () => {
  for (const height of [0.12, 0.16]) {
    const arm = 0.1;
    const s = createAncfShell(
      input([{ center: [0.5 - (Math.sqrt(3) * arm) / 2, 0.36, height - arm / 2], radius }])
    );
    const w = blank(),
      position = [0.5, 0.36, height],
      body = addBody(w, { type: 'kinematic-position', position });
    const c = createAncfShellCoupling(w, s, [{ sphere: 0, body }]);
    // 120 degrees about -Y moves the center through z=height-arm.
    setKinematicTarget(w, body, position, [0.5, 0, -Math.sqrt(3) / 2, 0]);
    const before = checksum(w);
    if (height === 0.12) {
      expect(() => stepCoupledAncfShell(c, 0.1)).toThrow(/swept/);
      expect(checksum(w)).toBe(before);
      expect(s.time).toBe(0);
    } else {
      expect(stepCoupledAncfShell(c, 0.1).points).toHaveLength(0);
      expect(s.displacement[48]).toBeCloseTo(Math.sqrt(3) * arm, 10);
    }
  }
});

const samples = readFileSync(new URL('fixtures/chrono-3443-world.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const square = (x: number[]) => x.reduce((s, v) => s + v * v, 0);
it('approaches native rigid pair trajectories and total mechanical energy with time refinement', () => {
  let prior = [0.000034, 0.016, 0.0018];
  for (const rate of [1, 2]) {
    const { world, bodies, coupling, shell } = stack(true);
    const rows = samples.filter((r) => r[0] === 2 && r[1] === rate);
    expect(rows).toHaveLength(3);
    const peak = [0, 0, 0];
    for (const r of rows.slice(1)) {
      let penalty = 0;
      for (let k = 0; k < rate; k++)
        penalty = stepCoupledAncfShell(coupling, 0.0005 / rate, { advance: wasm }).pressureEnergy;
      const [a, b] = bodies.map((body) => getPosition(world, body));
      const shellEnergy = sparseAncfShellResponse(shell);
      let energy = shellEnergy.kinetic + shellEnergy.strainEnergy + penalty;
      const momentum = ancfShellResultant(
        shell,
        Float64Array.from(shell.massMatrix.matvec(Array.from(shell.velocity)))
      ).force;
      for (const [i, body] of bodies.entries()) {
        const x = getPosition(world, body),
          v = getLinearVelocity(world, body),
          w = getAngularVelocity(world, body);
        peak[0] = Math.max(peak[0]!, error(x, r.slice(16 + 12 * i, 19 + 12 * i)));
        peak[1] = Math.max(peak[1]!, error(v, r.slice(19 + 12 * i, 22 + 12 * i)));
        energy += 0.5 * (mass * square(v) + I * square(w));
        for (let j = 0; j < 3; j++) momentum[j]! += mass * v[j]!;
      }
      const gap = Math.hypot(...a!.map((x, i) => x - b![i]!));
      energy += 0.5 * k * Math.max(0, 2 * radius - gap) ** 2;
      peak[2] = Math.max(peak[2]!, Math.abs(energy - r[6]!));
      expect(energy).toBeLessThan(rows[0]![6]!);
      expect(error(momentum, r.slice(7, 10))).toBeLessThan(1e-8);
    }
    for (const [i, x] of peak.entries()) expect(x).toBeLessThan(prior[i]!);
    prior = peak;
  }
}, 30000);
it('matches the first off-center native impact and balances the dynamic moment and power at the probe', () => {
  const w = blank(),
    offset = [0.055, 0.025, -0.015],
    initialSpin = [1, -3, 2];
  const body = addBody(w, {
    type: 'dynamic',
    mass,
    inertia: [0.002, 0.002, 0.002],
    position: center.map((x, j) => x - offset[j]!),
    linearVelocity: [0.35, -0.2, -0.3],
    angularVelocity: initialSpin,
  });
  const s = createSparseAncfShell(input(undefined, true, true));
  const c = createAncfShellCoupling(w, s, [{ sphere: 0, body }]);
  const h = 0.0005,
    r = stepCoupledAncfShell(c, h, strict),
    v = getLinearVelocity(w, body),
    omega = getAngularVelocity(w, body);
  const load = r.loads[0]!,
    p = r.points[0]!,
    row = samples.find((r) => r[0] === 3)!;
  expect(error(p.center, row.slice(13, 16))).toBeLessThan(4e-5);
  expect(error(omega, row.slice(22, 25))).toBeLessThan(0.1);
  expect(
    error(
      omega.map((x, i) => (0.002 * (x - initialSpin[i]!)) / h),
      load.torque
    )
  ).toBeLessThan(1e-8);
  // The reaction of the massless probe has the opposite sign to the load
  // delivered to the body. The two powers must cancel even at finite twist.
  let sum = 0;
  for (let j = 0; j < 3; j++) {
    sum += load.force[j]! * v[j]! + load.torque[j]! * omega[j]!;
    for (const d of [48 + j, 51 + j]) sum += s.reaction[d]! * s.velocity[d]!;
  }
  expect(Math.abs(sum)).toBeLessThan(1e-9);
}, 30000);
