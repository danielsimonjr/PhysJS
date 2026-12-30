import { expect, it } from 'bun:test';
import {
  addBody,
  createWorld,
  createWasmStepper,
  createAncfShellCoupling,
  stepCoupledAncfShell,
  snapshotAncfShellCoupling,
  restoreAncfShellCoupling,
  getLinearVelocity,
  ancfShellPoint,
  ancfShellResultant,
  ancfShellLoadResponse,
  ancfShellResponse,
  ancfBrickPoint,
  ancfShellModes,
  sparseAncfShellModes,
  ancfBrickPointLoad,
  ancfBrickFace,
  createAncfBrick,
  createSparseAncfBrick,
  closestAncfShell,
  sparseAncfShellResponse,
  sparseAncfShellLoadResponse,
  sparseAncfShellContactResponse,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfBrickOptions,
} from '../src/index';
const sites = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
] as const;
const cell = {
  nodes: [0, 1, 2, 3, 4, 5, 6, 7],
  lengthX: 1,
  lengthY: 1,
  lengthZ: 1,
  young: 1000,
  poisson: 0.25,
  density: 7,
};
const nodes = sites.map(([x, y, z]) => ({
  position: [x, y, z],
  gradientX: [1, 0, 0],
  gradientY: [0, 1, 0],
  gradientZ: [0, 0, 1],
}));
const cube: AncfBrickOptions = { family: '3843', nodes, bricks: [cell], gravity: [0, 0, 0] };
const peak = (a: ArrayLike<number>) => Math.max(...Array.from(a, Math.abs));
const err = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  peak(Array.from(a, (x, i) => x - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((sum, x, i) => sum + x * b[i]!, 0);
const arch = (x: number, y: number) => 0.18 * x * (1 - x) + 0.1 * y * (1 - y);
const curved = {
  ...cube,
  nodes: sites.map(([x, y, z]) => ({
    position: [x, y, z + arch(x, y)],
    gradientX: [1, 0, 0.18 * (1 - 2 * x)],
    gradientY: [0, 1, 0.1 * (1 - 2 * y)],
    gradientZ: [0, 0, 1],
  })),
};

it('integrates polynomial kinetic energy and reference volume on a distorted 3843 cell', () => {
  const a = 0.6,
    b = -0.3;
  const warped = sites.map(([x, y, z]) => ({
    position: [x, y * (1 + a * x ** 3), z * (1 + b * x ** 3)],
    gradientX: [1, 3 * a * y * x * x, 3 * b * z * x * x],
    gradientY: [0, 1 + a * x ** 3, 0],
    gradientZ: [0, 0, 1 + b * x ** 3],
    velocity: [x ** 3, 0, 0, 3 * x * x, 0, 0, 0, 0, 0, 0, 0, 0],
  }));
  // detJ=(1+a x³)(1+b x³), |v|²=x⁶. The four-point rule integrates detJ exactly.
  const T = 0.5 * cell.density * (1 / 7 + (a + b) / 10 + (a * b) / 13);
  const exact = createAncfBrick({ ...cube, nodes: warped });
  const native = createSparseAncfBrick({
    ...cube,
    nodes: warped,
    bricks: [{ ...cell, formulation: 'chrono-10' }],
  });
  for (const s of [exact, native])
    expect(s.totalMass).toBeCloseTo(cell.density * (1 + (a + b) / 4 + (a * b) / 7), 11);
  expect(ancfShellResponse(exact).kinetic).toBeCloseTo(T, 12);
  expect(Math.abs(sparseAncfShellResponse(native).kinetic - T)).toBeGreaterThan(1e-5);
  expect(ancfBrickPoint(exact, 0, 0, 0, 0).referenceJacobian).toBeCloseTo(
    ((1 + a / 8) * (1 + b / 8)) / 8,
    13
  );
}, 30000);

it('resolves the axial cubic mode and is objective under rigid motion, including deformed point couples', () => {
  const s = createAncfBrick({ ...cube, bricks: [{ ...cell, integration: 'full' }] });
  expect(s.rest).toHaveLength(96);
  expect(s.bricks[0]!.points).toHaveLength(343);
  const a = 0.09;
  for (const [i, [x]] of sites.entries()) {
    s.displacement[12 * i] = (a * x ** 3) / 3;
    s.displacement[12 * i + 3] = a * x * x;
  }
  // E_xx=a x² + a² x⁴ / 2, C_xxxx=1200.
  const r = ancfShellResponse(s);
  expect(r.strainEnergy).toBeCloseTo(
    0.5 * 1200 * ((a * a) / 5 + a ** 3 / 7 + (0.25 * a ** 4) / 9),
    11
  );
  const p = ancfBrickPoint(s, 0, 0.1, 0.31, -0.4);
  const force = [2, -1, 3],
    moment = [0.3, 0.7, -0.6];
  const total = ancfShellResultant(
    s,
    ancfBrickPointLoad(s, 0, 0.1, 0.31, -0.4, force, moment),
    p.position
  );
  expect(err(total.force, force)).toBeLessThan(1e-12);
  expect(err(total.moment, moment)).toBeLessThan(1e-12);
  for (let i = 0; i < 96; i += 3) {
    const [x, , z] = s.rest.slice(i, i + 3),
      t = i % 12 === 0 ? 1 : 0;
    s.displacement.set([-z! - x! + t, -t, x! - z! + 0.5 * t], i);
  }
  expect(peak(ancfShellResponse(s).internal)).toBeLessThan(1e-10);
}, 30000);

it('finds folds between the stations and rejects inverted Newton trials', () => {
  const section = (d: number) =>
    sites.map(([x, y, z], i) => ({
      ...nodes[i]!,
      position: [x ** 3 / 3 - 0.42 * x * x + (0.42 ** 2 + d) * x, y, z],
      gradientX: [(x - 0.42) ** 2 + d, 0, 0],
    }));
  expect(() => createAncfBrick({ ...cube, nodes: section(-0.0002) })).toThrow(/Inverted/);
  const valid = createAncfBrick({ ...cube, nodes: section(0.0002) });
  const trial = valid.rest.map((_, i) =>
    i % 12 === 0 ? -0.0004 * sites[Math.floor(i / 12)]![0] : i % 12 === 3 ? -0.0004 : 0
  );
  expect(() => ancfShellResponse(valid, trial)).toThrow(/Inverted/);
}, 30000);

it('distinguishes physical exterior faces and removes exactly the common interfaces', () => {
  const extra = [1, 2, 5, 6].map((i) => ({
    ...nodes[i]!,
    position: [2, ...nodes[i]!.position.slice(1)],
  }));
  const right = { ...cell, nodes: [1, 8, 9, 2, 5, 10, 11, 6] };
  const pair = { ...cube, nodes: [...nodes, ...extra], bricks: [cell, right] };
  const s = createSparseAncfBrick(pair);
  expect(s.elements).toHaveLength(10);
  expect(ancfBrickFace(s, 0, 1)).toBeUndefined();
  expect(ancfBrickFace(s, 1, 0)).toBeUndefined();
  expect(ancfBrickFace(s, 1, 1)).toBe(5);
  expect(err(ancfShellPoint(s, 5, 0.2, -0.6).position, [2, 0.6, 0.2])).toBeLessThan(1e-12);
  expect(() => ancfShellPoint(s, 0, 0, 0, 1)).toThrow(/zeta/);
  expect(() => ancfBrickPoint(s, 2, 0, 0, 0)).toThrow(/index/);
  expect(() => ancfBrickPoint(s, 0, 0, 0, 1.1)).toThrow(/outside/);
  expect(() =>
    createSparseAncfBrick({ ...pair, bricks: [cell, { ...right, lengthY: 0.95 }] })
  ).toThrow(/face/);
  expect(() => createAncfBrick({ ...cube, bricks: [cell, cell] })).toThrow(/face/);
  expect(() => createAncfBrick({ ...cube, bricks: [{ ...cell, nodes: [0, 1] }] })).toThrow(/eight/);
}, 30000);

it('transfers follower pressure on all six oriented faces and differentiates the closed surface load', () => {
  const p = 2.5;
  const model = {
    ...curved,
    surfaceLoads: Array.from({ length: 6 }, (_, element) => ({ element, pressure: p })),
  };
  const d = createAncfBrick(model),
    s = createSparseAncfBrick(model);
  const a = ancfShellLoadResponse(d),
    b = sparseAncfShellLoadResponse(s);
  expect(err(a.force, b.force)).toBeLessThan(1e-11);
  const resultant = ancfShellResultant(d, a.force);
  expect(peak(resultant.force)).toBeLessThan(1e-11);
  expect(peak(resultant.moment)).toBeLessThan(1e-11);
  // The exact volume is one. Virtual work for uniform dilation is 3 p V.
  expect(dot(a.force, d.rest)).toBeCloseTo(3 * p, 11);
  const du = Array.from(s.rest, (_, i) => Math.sin(0.27 * i)),
    step = 2e-7;
  const probe = (t: number) =>
    ancfShellLoadResponse(
      d,
      Float64Array.from(du, (x) => x * t)
    ).force;
  const plus = probe(step),
    minus = probe(-step),
    fd = plus.map((x, i) => (x - minus[i]!) / (2 * step));
  expect(err(fd, b.tangent.matvec(du))).toBeLessThan(2e-7);
  expect(
    err(
      fd,
      a.tangent.map((row) => dot(row, du))
    )
  ).toBeLessThan(2e-7);
}, 30000);
it('projects to an interior curved face and conserves the sliding impulse including the sphere offset', () => {
  const x = 0.31,
    y = 0.47,
    z = 1;
  const a = 0.18 * (1 - 2 * x),
    b = 0.1 * (1 - 2 * y);
  const h = 0.046 / Math.hypot(a, b, 1);
  const point = [x, y, arch(x, y) + z];
  const center = [x - a * h, y - b * h, point[2]! + h];
  const s = createSparseAncfBrick({
    ...curved,
    sphereContact: {
      spheres: [
        {
          center,
          radius: 0.05,
          mass: 0.4,
          velocity: [1.5, 0.2, -0.2],
          angularVelocity: [0.2, -0.3, 0.5],
        },
      ],
      surfaceRadius: 0,
      zeta: 0,
      normalStiffness: 5000,
      normalDamping: 2,
      shearDamping: 12,
      friction: 0.2,
    },
  });
  expect(s.sphereContact!.spheres[0]!.dof).toBe(96);
  const foot = closestAncfShell(s, center);
  expect(err(foot.position, point)).toBeLessThan(1e-11);
  expect(foot.distance).toBeCloseTo(0.046, 11);
  const dt = 0.002,
    r = sparseAncfShellContactResponse(s, s.displacement, dt);
  expect(r.points[0]!.sliding).toBe(true);
  expect(r.frictionPower).toBeGreaterThan(0);
  const net = ancfShellResultant(s, r.load, [0.31, -0.18, 0.14]);
  expect(peak(net.force)).toBeLessThan(1e-10);
  expect(peak(net.moment)).toBeLessThan(1e-10);
  const du = Array.from(s.rest, (_, i) => Math.sin(0.47 * i));
  const probe = (t: number) =>
    sparseAncfShellContactResponse(
      s,
      Float64Array.from(du, (x) => t * x),
      dt,
      s.velocity.map((x, i) => x + (t * du[i]!) / dt)
    ).load;
  const eps = 2e-7,
    p = probe(eps),
    m = probe(-eps);
  const fd = p.map((x, i) => (x - m[i]!) / (2 * eps));
  expect(err(fd, r.tangent.matvec(du)) / peak(fd)).toBeLessThan(2e-7);
}, 30000);

it('replays the 3843 scenario in JSON and YAML and keeps committed states after rejected static and transient steps', () => {
  const options = {
    ...cube,
    surfaceLoads: [{ element: 1, pressure: 0.2 }],
    nodes: cube.nodes.map((n) => ({ ...n, fixed: Array<boolean>(12).fill(!n.position[0]) })),
  };
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-shell', options }, 'yaml'),
    'yaml'
  );
  const s = loadContinuum(serializeContinuum({ version: 1, type: 'sparse-ancf-shell', options }));
  if (d.type !== 'ancf-shell' || s.type !== 'sparse-ancf-shell') throw Error();
  expect(d.rest).toEqual(s.rest);
  expect(d.family).toBe('3843');
  solveSparseAncfShell(s, { absoluteTolerance: 1e-9 });
  expect(s.displacement[12 * 5]).toBeGreaterThan(0);
  const f = ancfShellResultant(s, sparseAncfShellLoadResponse(s).force);
  const reaction = ancfShellResultant(s);
  expect(
    err(
      reaction.force,
      f.force.map((x) => -x)
    )
  ).toBeLessThan(1e-8);
  const state = () => [
    s.time,
    s.displacement.slice(),
    s.velocity.slice(),
    s.reaction.slice(),
    s.previousFollowerPressure.slice(),
  ];
  const old = state();
  s.followerPressure[1] = 100;
  const reject = { maxIterations: 1, relativeTolerance: 1e-14, absoluteTolerance: 1e-14 };
  expect(() => solveSparseAncfShell(s, reject)).toThrow();
  expect(state()).toEqual(old);
  expect(() => stepSparseAncfShell(s, 0.02, reject)).toThrow();
  expect(state()).toEqual(old);
}, 30000);

it('replays a bound sphere on the curved brick face from a dense TS checkpoint in a sparse WASM world', () => {
  const world = () => createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
  const mass = 0.25,
    radius = 0.025,
    k = 5000,
    dt = 0.001;
  const nodes = curved.nodes.map((n) => ({ ...n, fixed: Array<boolean>(12).fill(true) }));
  const center = [0.5, 0.5, 1 + arch(0.5, 0.5) + radius - 0.003];
  const options = {
    ...curved,
    nodes,
    sphereContact: {
      spheres: [{ center, radius }],
      surfaceRadius: 0,
      zeta: 0,
      normalStiffness: k,
    },
  };
  const w = world(),
    s = createAncfBrick(options);
  const body = addBody(w, {
    type: 'dynamic',
    position: center,
    mass,
    inertia: [0.001, 0.001, 0.001],
  });
  const c = createAncfShellCoupling(w, s, [{ sphere: 0, body }]);
  const strict = { forceTolerance: 1e-9, relativeTolerance: 1e-10 };
  const r = stepCoupledAncfShell(c, dt, strict);
  const force = (k * 0.003) / (1 + (dt ** 2 * k) / mass);
  expect(r.points[0]!.normalForce).toBeCloseTo(force, 7);
  expect(getLinearVelocity(w, body)[2]).toBeCloseTo((dt * force) / mass, 9);
  const other = world(),
    sparse = createSparseAncfBrick(options);
  const restored = restoreAncfShellCoupling(other, sparse, snapshotAncfShellCoupling(c));
  const ref = stepCoupledAncfShell(c, dt, strict);
  const replay = stepCoupledAncfShell(restored, dt, { ...strict, advance: createWasmStepper() });
  expect(replay.points[0]!.normalForce).toBeCloseTo(ref.points[0]!.normalForce, 7);
  expect(err(s.reaction, sparse.reaction)).toBeLessThan(1e-7);
  expect(err(s.velocity, sparse.velocity)).toBeLessThan(1e-9);
}, 30000);
it('resolves a single axial-gradient mode with consistent mass in both matrix formats', () => {
  // U_x=x(1−x)²(1−y)(1−z) at the A corner. ∫h²=1/105 and ∫h'²=2/15.
  const model = {
    ...cube,
    nodes: nodes.map((n, i) => ({
      ...n,
      fixed: Array.from({ length: 12 }, (_, k) => i !== 0 || k !== 3),
    })),
  };
  const k = (1200 * 2) / 135 + (2 * 400) / 315,
    m = cell.density / 945;
  const expected = Math.sqrt(k / m) / (2 * Math.PI);
  expect(ancfShellModes(createAncfBrick(model))[0]!.frequency).toBeCloseTo(expected, 9);
  expect(sparseAncfShellModes(createSparseAncfBrick(model), 1).modes[0]!.frequency).toBeCloseTo(
    expected,
    9
  );
}, 30000);

it('separates orthotropic world axes from the rotating material chart and prescribed material axes', () => {
  const material = {
    nodes: cell.nodes,
    lengthX: 1,
    lengthY: 1,
    lengthZ: 1,
    density: 7,
    orthotropic: {
      young1: 1000,
      young2: 2000,
      young3: 1500,
      poisson12: 0,
      poisson13: 0,
      poisson23: 0,
      shear12: 400,
      shear13: 400,
      shear23: 400,
    },
  };
  const rotated = sites.map(([x, y, z]) => ({
    position: [-y, x, z],
    gradientX: [0, 1, 0],
    gradientY: [-1, 0, 0],
    gradientZ: [0, 0, 1],
  }));
  const quarter = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  for (const [e, young] of [
    [material, 1000],
    [{ ...material, formulation: 'chrono-10' }, 2000],
    [{ ...material, materialRotation: quarter }, 2000],
  ] as const) {
    const s = createSparseAncfBrick({ ...cube, nodes: rotated, bricks: [e] });
    s.displacement.set(s.rest.map((x, i) => (i % 3 === 1 ? 0.1 * x : 0)));
    const p = ancfBrickPoint(s, 0, 0.1, -0.5, 0.2);
    expect(p.referenceStress[1]![1]).toBeCloseTo(young * 0.105, 10);
    expect(p.referenceStress[0]![0]).toBeCloseTo(0, 10);
  }
}, 30000);
