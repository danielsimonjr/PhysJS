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
  ancfShellPointLoad,
  ancfShellMoment,
  ancfShellResultant,
  ancfShellLoadResponse,
  ancfShellResponse,
  createAncfShell,
  createSparseAncfShell,
  closestAncfShell,
  sparseAncfShellResponse,
  sparseAncfShellLoadResponse,
  sparseAncfShellContactResponse,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfShell3833Options,
  type AncfShellElement,
} from '../src/index';

const sites = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0.5, 0],
  [1, 0.5],
  [0.5, 1],
  [0, 0.5],
] as const;
const thickness = 0.2;
const material = { young: 1000, poisson: 0.25, density: 7, thickness };
function panel(e: Partial<AncfShellElement> = {}): AncfShell3833Options {
  return {
    family: '3833',
    nodes: sites.map(([x, y]) => ({
      position: [x, y, 0],
      gradientZ: [0, 0, 1],
      curvatureZ: [0, 0, 0],
    })),
    elements: [{ nodes: sites.map((_, i) => i), lengthX: 1, lengthY: 1, layers: [material], ...e }],
  };
}
const peak = (a: ArrayLike<number>) => Math.max(...Array.from(a, Math.abs));
const err = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  peak(Array.from(a, (x, i) => x - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((sum, x, i) => sum + x * b[i]!, 0);
const arch = (x: number, y: number) => 0.35 * x * (1 - x) + 0.15 * y * (1 - y);
const curved = {
  ...panel(),
  nodes: sites.map(([x, y]) => ({
    position: [x, y, arch(x, y)],
    gradientZ: [0, 0, 1],
    curvatureZ: [0, 0, 0.2 + x],
  })),
};

it('preserves the curved geometry, thickness field and rigid rotations of a 3833 panel', () => {
  const s = createSparseAncfShell(curved);
  expect(s.family).toBe('3833');
  expect(s.dofsPerNode).toBe(9);
  expect(s.rest).toHaveLength(72);
  expect(s.elements[0]!.points).toHaveLength(18);
  const x = 0.22,
    y = 0.73,
    z = 0.074;
  const p = ancfShellPoint(s, 0, 2 * x - 1, 2 * y - 1, (2 * z) / thickness);
  expect(err(p.position, [x, y, arch(x, y) + z + (0.2 + x) * z * z * 0.5])).toBeLessThan(1e-13);
  const T = [-1, 2, 0.5];
  // Rotate all 24 vectors, translating just the eight positions.
  for (let i = 0; i < 72; i += 3) {
    const [a, , c] = s.rest.slice(i, i + 3);
    const d = [-c! - a!, 0, a! - c!];
    s.displacement.set(
      d.map((v, k) => v + (i % 9 === 0 ? T[k]! : 0)),
      i
    );
  }
  const r = sparseAncfShellResponse(s);
  expect(peak(r.internal)).toBeLessThan(1e-9);
  expect(r.strainEnergy).toBeLessThan(1e-22);
  const rotated = ancfShellPoint(s, 0, 2 * x - 1, 2 * y - 1, (2 * z) / thickness);
  expect(err(rotated.position, [-p.position[2]! - 1, y + 2, x + 0.5])).toBeLessThan(1e-12);
});

it('resolves the thickness curvature mode, its kinetic energy and nonlinear strain under both integration rules', () => {
  for (const integration of ['standard', 'full'] as const) {
    const s = createAncfShell(panel({ integration }));
    const k = 1.7,
      rate = 3,
      t = thickness;
    for (let i = 8; i < s.rest.length; i += 9) {
      s.displacement[i] = k;
      s.velocity[i] = rate;
    }
    const response = ancfShellResponse(s);
    // u_z=k z²/2, E_zz=k z+(k z)²/2. D_zzzz=1200 Pa.
    const fourth = t ** 4 / (integration === 'standard' ? 144 : 80);
    const elastic = 0.5 * 1200 * t * ((k * k * t * t) / 12 + (k ** 4 * fourth) / 4);
    expect(response.strainEnergy).toBeCloseTo(elastic, 11);
    expect(response.kinetic).toBeCloseTo(
      (0.5 * material.density * t * rate * rate * t ** 4) / 320,
      14
    );
    expect(s.totalMass).toBeCloseTo(material.density * t, 12);
    const p = ancfShellPoint(s, 0, 0.2, -0.4, 1);
    expect(p.strain[2]![2]).toBeCloseTo((k * t) / 2 + (k * t) ** 2 / 8, 12);
    expect(p.jacobian).toBeCloseTo(1 + (k * t) / 2, 12);
  }
});

it('certifies positive Jacobians between Gauss points and rejects a narrow folded interval', () => {
  // On the nodal surface J=(x−.42)²+d. No quadrature station detects d=−.001.
  const section = (d: number) =>
    sites.map(([x, y]) => ({
      position: [x, y, 0],
      gradientZ: [0, 0, (x - 0.42) ** 2 + d],
      curvatureZ: [0, 0, 0],
    }));
  expect(() => createAncfShell({ ...panel(), nodes: section(-0.001) })).toThrow(/Inverted/);
  const valid = createAncfShell({ ...panel(), nodes: section(0.001) });
  expect(valid.totalMass).toBeCloseTo(
    material.density * thickness * (1 / 3 - 0.42 + 0.42 ** 2 + 0.001),
    10
  );
  const trial = valid.rest.map((_, i) => (i % 9 === 5 ? -0.002 : 0));
  expect(() => ancfShellResponse(valid, trial)).toThrow(/Inverted/);
});

it('transfers face pressure and point forces to corner, edge and derivative coordinates with exact moment', () => {
  const options = { ...panel(), surfaceLoads: [{ element: 0, pressure: 12, zeta: 1 }] };
  const d = createAncfShell(options),
    s = createSparseAncfShell(options);
  const a = ancfShellLoadResponse(d),
    b = sparseAncfShellLoadResponse(s);
  expect(err(a.force, b.force)).toBeLessThan(1e-11);
  const h = thickness / 2;
  for (const [i] of sites.entries()) {
    const f = i < 4 ? -1 : 4;
    expect(a.force[9 * i + 2]).toBeCloseTo(f, 11);
    expect(a.force[9 * i + 5]).toBeCloseTo(f * h, 11);
    expect(a.force[9 * i + 8]).toBeCloseTo(0.5 * f * h * h, 11);
  }
  const q = ancfShellPointLoad(s, 0, 1, 0, 1, [0, 2, 0]);
  expect(err(ancfShellMoment(s, 5, q), [-2 * h, 0, 0])).toBeLessThan(1e-13);
  const total = ancfShellResultant(s, q);
  expect(err(total.force, [0, 2, 0])).toBeLessThan(1e-13);
  expect(err(total.moment, [-2 * h, 0, 2])).toBeLessThan(1e-13);
  const du = Array.from(s.rest, (_, i) => Math.sin(0.27 * i)),
    step = 2e-7;
  const probe = (t: number) =>
    ancfShellLoadResponse(
      d,
      Float64Array.from(du, (x) => x * t)
    ).force;
  const p = probe(step),
    m = probe(-step),
    fd = p.map((x, i) => (x - m[i]!) / (2 * step));
  expect(err(fd, b.tangent.matvec(du))).toBeLessThan(2e-7);
  expect(
    err(
      fd,
      a.tangent.map((row) => dot(row, du))
    )
  ).toBeLessThan(2e-7);
});

it('projects to an interior curved face and conserves the sliding impulse including the sphere offset', () => {
  const x = 0.31,
    y = 0.47,
    z = 0.1;
  const a = 0.35 * (1 - 2 * x) + 0.5 * z * z,
    b = 0.15 * (1 - 2 * y);
  const h = 0.046 / Math.hypot(a, b, 1);
  const point = [x, y, arch(x, y) + z + 0.5 * z * z * (0.2 + x)];
  const center = [x - a * h, y - b * h, point[2]! + h];
  const s = createSparseAncfShell({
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
      zeta: 1,
      normalStiffness: 5000,
      normalDamping: 2,
      shearDamping: 12,
      friction: 0.2,
    },
  });
  expect(s.sphereContact!.spheres[0]!.dof).toBe(72);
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
});

it('replays the 3833 scenario in JSON and YAML and keeps committed states after rejected static and transient steps', () => {
  const options = {
    ...panel({ followerPressure: 0.2 }),
    nodes: panel().nodes.map((n) => ({ ...n, fixed: Array<boolean>(9).fill(!n.position[0]) })),
  };
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-shell', options }, 'yaml'),
    'yaml'
  );
  const s = loadContinuum(serializeContinuum({ version: 1, type: 'sparse-ancf-shell', options }));
  if (d.type !== 'ancf-shell' || s.type !== 'sparse-ancf-shell') throw Error();
  expect(d.rest).toEqual(s.rest);
  expect(d.family).toBe('3833');
  solveSparseAncfShell(s, { absoluteTolerance: 1e-9 });
  expect(s.displacement[9 * 5 + 2]).toBeGreaterThan(0);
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
  s.followerPressure[0] = 10;
  const reject = { maxIterations: 1, relativeTolerance: 1e-14, absoluteTolerance: 1e-14 };
  expect(() => solveSparseAncfShell(s, reject)).toThrow();
  expect(state()).toEqual(old);
  expect(() => stepSparseAncfShell(s, 0.02, reject)).toThrow();
  expect(state()).toEqual(old);
}, 30000);

it('requires eight unique nodes, three vectors per node, nine restraints and compatible shared edge nodes', () => {
  const options = panel(),
    e = options.elements[0]!;
  expect(() => createAncfShell({ ...options, elements: [{ ...e, nodes: [0, 1, 2, 3] }] })).toThrow(
    /eight/
  );
  expect(() =>
    createAncfShell({
      ...options,
      nodes: options.nodes.map((n) => ({ ...n, fixed: Array(12).fill(true) })),
    })
  ).toThrow(/restraints/);
  expect(() =>
    createAncfShell({
      ...options,
      nodes: options.nodes.map((n) => ({ ...n, gradientX: [1, 0, 0] })),
    })
  ).toThrow();
  expect(() =>
    createAncfShell({
      ...options,
      nodes: [...options.nodes, options.nodes[4]!],
      elements: [e, { ...e, nodes: [0, 1, 2, 3, 8, 5, 6, 7] }],
    })
  ).toThrow(/shared/);
});

it('replays a bound sphere on the curved outer face from a dense TS checkpoint in a sparse WASM world', () => {
  const world = () => createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
  const mass = 0.25,
    radius = 0.025,
    k = 5000,
    dt = 0.001;
  const nodes = sites.map(([x, y]) => ({
    position: [x, y, arch(x, y)],
    gradientZ: [0, 0, 1],
    curvatureZ: [0, 0, 0.2],
    fixed: Array<boolean>(9).fill(true),
  }));
  // At the apex the surface normal stays vertical. The 0.003 m overlap
  // excites a single contact oscillator against the clamped panel.
  const center = [0.5, 0.5, arch(0.5, 0.5) + 0.1 + 0.5 * 0.2 * 0.1 ** 2 + radius - 0.003];
  const options = {
    ...panel(),
    nodes,
    sphereContact: {
      spheres: [{ center, radius }],
      surfaceRadius: 0,
      zeta: 1,
      normalStiffness: k,
    },
  };
  const w = world(),
    s = createAncfShell(options);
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
    sparse = createSparseAncfShell(options);
  const restored = restoreAncfShellCoupling(other, sparse, snapshotAncfShellCoupling(c));
  const ref = stepCoupledAncfShell(c, dt, strict);
  const replay = stepCoupledAncfShell(restored, dt, { ...strict, advance: createWasmStepper() });
  expect(replay.points[0]!.normalForce).toBeCloseTo(ref.points[0]!.normalForce, 7);
  expect(err(s.reaction, sparse.reaction)).toBeLessThan(1e-7);
  expect(err(s.velocity, sparse.velocity)).toBeLessThan(1e-9);
}, 30000);
