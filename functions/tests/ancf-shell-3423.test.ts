import { it, expect } from 'bun:test';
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
  ancfShellTiedPoint,
  ancfShellLayerPoint,
  ancfShellStrainModes,
  ancfShellResultant,
  ancfShellResponse,
  createAncfShell,
  createSparseAncfShell,
  sparseAncfShellResponse,
  closestAncfShell,
  sparseAncfShellLoadResponse,
  sparseAncfShellContactResponse,
  stepAdaptive,
  solveSparseAncfShell,
  stepSparseAncfShell,
  serializeContinuum,
  loadContinuum,
  type AncfShell3423Options,
  type AncfShellElement,
  type AncfShellLayer,
} from '../src/index';
const sites = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
const iso = { young: 1000, poisson: 0.25, density: 7, thickness: 0.2 };
const second: AncfShellLayer = {
  density: 9,
  angle: 0.41,
  thickness: 0.073,
  alphaDamp: 0.007,
  orthotropic: {
    young1: 5400,
    young2: 2200,
    young3: 1600,
    poisson12: 0.2,
    poisson13: 0.1,
    poisson23: 0.23,
    shear12: 760,
    shear13: 620,
    shear23: 450,
  },
};
function panel(e: Partial<AncfShellElement> = {}): AncfShell3423Options {
  return {
    family: '3423',
    nodes: sites.map(([x, y]) => ({ position: [x, y, 0], gradientZ: [0, 0, 1] })),
    elements: [{ lengthX: 1, lengthY: 1, nodes: [0, 1, 2, 3], layers: [iso], ...e }],
  };
}
const peak = (a: ArrayLike<number>) => Math.max(...Array.from(a, Math.abs));
const err = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  peak(Array.from(a, (x, i) => x - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((s, x, i) => s + x * b[i]!, 0);
const arch = (x: number, y: number) => 0.23 * (x - 0.5) * (y - 0.5);
const curved = {
  ...panel(),
  nodes: sites.map(([x, y]) => ({ position: [x, y, arch(x, y)], gradientZ: [0, 0, 1] })),
};
it('removes linear shear and transverse normal locking in uniform curvature even for a very thin 3423 strip', () => {
  for (const t of [0.2, 0.0005])
    for (const integration of ['standard', 'full'] as const) {
      const s = createAncfShell(panel({ layers: [{ ...iso, thickness: t }], integration }));
      expect(s.dofsPerNode).toBe(6);
      expect(s.elements[0]!.points).toHaveLength(integration === 'full' ? 27 : 8);
      // Unit curvature about y. At each shear tie the linear x-director
      // perturbation vanishes. E_xx=z, E_zz=−ν z/(1−ν), σ_zz=0.
      const du = Array<number>(24).fill(0);
      for (const [i, [x]] of sites.entries()) du[6 * i + 3] = x - 0.5;
      const K = ancfShellResponse(s).tangent;
      const k = dot(
        du,
        K.map((r) => dot(r, du))
      );
      expect(k / ((iso.young * t ** 3) / (12 * (1 - iso.poisson ** 2)))).toBeCloseTo(1, 8);
      s.velocity.set(du);
      const modes = ancfShellStrainModes(s, 0, 0);
      expect(modes.rates[4]).toBeCloseTo(-t / 6, 11);
      const p = ancfShellPoint(s, 0, 0.6, 0.4, 1);
      expect(p.strainRate[0]![0]).toBeCloseTo(t / 2, 11);
      expect(p.strainRate[0]![2]).toBeCloseTo(0, 12);
      expect(p.strainRate[2]![2]).toBeCloseTo(-t / 6, 11);
      expect(ancfShellTiedPoint(s, 0, 0, 0.6, 0.4, 1).strainRate[2]![2]).toBeCloseTo(0, 12);
    }
}, 30000);
it('preserves a homogeneous affine stretch after splitting the thickness and distinguishes the native corner ordering', () => {
  const t = 0.2,
    a = 0.08,
    E = a + 0.5 * a * a;
  for (const layers of [
    [iso],
    [
      { ...iso, thickness: 0.06 },
      { ...iso, thickness: 0.14 },
    ],
  ]) {
    const s = createAncfShell(panel({ layers }));
    for (let i = 0; i < 4; i++) s.displacement[i * 6 + 5] = a;
    expect(ancfShellResponse(s).strainEnergy).toBeCloseTo(0.5 * t * 1200 * E * E, 11);
    for (const i of layers.keys()) {
      expect(peak(ancfShellStrainModes(s, 0, i).parameters)).toBeLessThan(1e-13);
      expect(ancfShellLayerPoint(s, 0, i, 0.36, -0.72, 0.2).stress[2]![2]).toBeCloseTo(
        1200 * E,
        10
      );
    }
  }
  for (const formulation of ['section', 'chrono-10'] as const) {
    const s = createAncfShell(panel({ formulation }));
    s.displacement[17] = a;
    expect(ancfShellTiedPoint(s, 0, 0, 1, 1).strain[2]![2]).toBeCloseTo(
      formulation === 'section' ? E : 0,
      12
    );
    expect(ancfShellTiedPoint(s, 0, 0, -1, 1).strain[2]![2]).toBeCloseTo(
      formulation === 'chrono-10' ? E : 0,
      12
    );
  }
});
it('differentiates the condensed multilayer energy, force, modes and viscous response at a finite deformation', () => {
  const model = {
    ...curved,
    elements: panel({
      layers: [{ ...iso, alphaDamp: 0.02 }, second],
      midsurfaceOffset: 0.03,
      integration: 'full',
    }).elements,
  };
  const s = createSparseAncfShell(model),
    d = createAncfShell(model);
  const du = s.rest.map((_, i) => Math.cos(0.35 * i));
  s.displacement.set(s.rest.map((_, i) => 0.035 * Math.cos(0.72 * i)));
  s.velocity.set(s.rest.map((_, i) => 0.22 * Math.sin(0.42 * i)));
  const r = sparseAncfShellResponse(s);
  const dense = ancfShellResponse(d, s.displacement, s.velocity);
  expect(err(r.internal, dense.internal)).toBeLessThan(1e-11);
  const net = ancfShellResultant(s, r.internal);
  expect(peak(net.force)).toBeLessThan(1e-10);
  expect(peak(net.moment)).toBeLessThan(1e-10);
  const v = s.velocity,
    u = s.displacement,
    zero = v.map(() => 0),
    eps = 1e-6;
  const elastic = ancfShellResponse(d, u, zero);
  expect(r.materialPower).toBeGreaterThan(0);
  expect(dot(v, r.internal) - dot(v, elastic.internal)).toBeCloseTo(r.materialPower, 10);
  for (const rate of [true, false]) {
    const probe = (t: number) =>
      ancfShellResponse(
        d,
        u.map((x, i) => (rate ? x : x + t * du[i]!)),
        v.map((x, i) => (rate ? x + t * du[i]! : x))
      );
    const p = probe(eps),
      m = probe(-eps);
    if (!rate)
      expect((p.strainEnergy - m.strainEnergy) / (2 * eps)).toBeCloseTo(
        dot(elastic.internal, du),
        7
      );
    const fd = p.internal.map((x, i) => (x - m.internal[i]!) / (2 * eps));
    const A = rate ? r.dampingMatrix : r.tangent,
      B = rate ? dense.dampingMatrix : dense.tangent;
    expect(err(fd, A.matvec(Array.from(du))) / peak(fd)).toBeLessThan(2e-8);
    expect(
      err(
        fd,
        B.map((row) => dot(row, du))
      ) / peak(fd)
    ).toBeLessThan(2e-8);
  }
  const mode = ancfShellStrainModes(s, 0, 1);
  const sample = (t: number) => {
    d.displacement.set(u.map((x, i) => x + t * v[i]!));
    return ancfShellStrainModes(d, 0, 1).parameters;
  };
  const p = sample(eps),
    m = sample(-eps);
  expect(
    err(
      p.map((x, i) => (x - m[i]!) / (2 * eps)),
      mode.rates
    )
  ).toBeLessThan(1e-9);
}, 30000);
it('preserves rigid rotation, gradient mass and uniform acceleration under adaptive integration', () => {
  const options = { ...curved, gravity: [0, 0, -9.81] };
  const s = createSparseAncfShell(options);
  const u = s.rest.map((x, i) =>
    i % 3 === 0 ? -s.rest[i + 2]! - x + (i % 6 === 0 ? 2 : 0) : i % 3 === 2 ? s.rest[i - 2]! - x : 0
  );
  expect(peak(sparseAncfShellResponse(s, u).internal)).toBeLessThan(1e-10);
  const v = s.velocity.map((_, i) => (i % 6 === 3 ? 1 : 0));
  expect(sparseAncfShellResponse(s, s.displacement, v).kinetic).toBeCloseTo(
    (iso.density * iso.thickness ** 3) / 24,
    12
  );
  const dt = 0.002;
  expect(stepAdaptive(s, dt).method).toBe('sdirk2');
  for (const i of [2, 8, 14, 20]) {
    expect(s.velocity[i]).toBeCloseTo(-9.81 * dt, 10);
    expect(s.displacement[i]).toBeCloseTo(-0.5 * 9.81 * dt ** 2, 10);
    expect(s.displacement[i + 3]).toBeCloseTo(0, 10);
  }
}, 30000);
it('rejects bad directors, folded trial maps and invalid element or layer IDs', () => {
  const p = panel();
  expect(() =>
    createAncfShell({
      ...p,
      nodes: p.nodes.map((n, i) => (i === 2 ? { ...n, gradientZ: [0, 0, -1] } : n)),
    })
  ).toThrow(/Inverted/);
  expect(() =>
    createAncfShell({ ...p, nodes: p.nodes.map((n) => ({ ...n, fixed: Array(12).fill(false) })) })
  ).toThrow(/restraints/);
  const model = createAncfShell(p);
  const u = model.rest.map((_, i) => (i === 23 ? -1.1 : 0));
  expect(() => ancfShellResponse(model, u)).toThrow(/Inverted/);
  expect(() => ancfShellTiedPoint(model, 0, -1, 0, 0)).toThrow(/layer/);
  expect(() => ancfShellStrainModes(model, 1, 0)).toThrow(/layer/);
  expect(() => ancfShellStrainModes(model, 0, 0.1)).toThrow(/layer/);
});
it('projects to an interior curved face and conserves the sliding impulse including the sphere offset', () => {
  const x = 0.31,
    y = 0.47,
    z = 0.1;
  const a = 0.23 * (y - 0.5),
    b = 0.23 * (x - 0.5);
  const h = 0.046 / Math.hypot(a, b, 1);
  const point = [x, y, arch(x, y) + z];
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
  expect(s.sphereContact!.spheres[0]!.dof).toBe(24);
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

it('replays the 3423 scenario in JSON and YAML and keeps committed states after rejected static and transient steps', () => {
  const options = {
    ...panel({ followerPressure: 0.2 }),
    nodes: panel().nodes.map((n) => ({ ...n, fixed: Array<boolean>(6).fill(!n.position[0]) })),
  };
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-shell', options }, 'yaml'),
    'yaml'
  );
  const s = loadContinuum(serializeContinuum({ version: 1, type: 'sparse-ancf-shell', options }));
  if (d.type !== 'ancf-shell' || s.type !== 'sparse-ancf-shell') throw Error();
  expect(d.rest).toEqual(s.rest);
  expect(d.family).toBe('3423');
  solveSparseAncfShell(s, { absoluteTolerance: 1e-9 });
  expect(s.displacement[6 * 2 + 2]).toBeGreaterThan(0);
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

it('replays a bound sphere on the curved outer face from a dense TS checkpoint in a sparse WASM world', () => {
  const world = () => createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
  const mass = 0.25,
    radius = 0.025,
    k = 5000,
    dt = 0.001;
  const nodes = sites.map(([x, y]) => ({
    position: [x, y, arch(x, y)],
    gradientZ: [0, 0, 1],

    fixed: Array<boolean>(6).fill(true),
  }));
  // At the saddle center the surface normal stays vertical. The 0.003 m overlap
  // excites a single contact oscillator against the clamped panel.
  const center = [0.5, 0.5, arch(0.5, 0.5) + 0.1 + radius - 0.003];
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
it('converges quadratically to the tip-load bending and shear compliance of a small-deflection cantilever strip', () => {
  // A unit length and width, zero Poisson ratio, and constraints on
  // in-plane translation and all but the x gradient eliminate anticlastic
  // bending, axial stretch and twist. Only w and the x director vary.
  const thickness = 0.015,
    young = 2.1e6,
    P = 1e-6;
  const bending = (4 * P) / (young * thickness ** 3),
    shear = (2 * P) / (young * thickness);
  let previous = 0;
  for (const n of [1, 2, 4, 8]) {
    const nodes = [],
      elements = [];
    for (let i = 0; i <= n; i++) {
      for (const y of [0, 1]) {
        nodes.push({
          position: [i / n, y, 0],
          gradientZ: [0, 0, 1],
          fixed: [true, true, i === 0, i === 0, true, true],
        });
      }
      if (i < n)
        elements.push({
          nodes: [0, 2, 3, 1].map((j) => 2 * i + j),
          lengthX: 1 / n,
          lengthY: 1,
          layers: [{ density: 1, young, thickness, poisson: 0 }],
        });
    }
    const s = createSparseAncfShell({ family: '3423', nodes, elements });
    s.load[12 * n + 2] = s.load[12 * n + 8] = P / 2;
    solveSparseAncfShell(s, { absoluteTolerance: 1e-13, relativeTolerance: 1e-7 });
    const w = s.displacement[12 * n + 2]!;
    // Summing the squared midpoint moments of a unit tip force yields
    // (1−1/(4n²)) of the exact bending compliance.
    expect(w / (bending * (1 - 1 / (4 * n * n)) + shear)).toBeCloseTo(1, 6);
    const gap = (bending + shear - w) / bending;
    if (previous) expect(previous / gap).toBeCloseTo(4, 4);
    previous = gap;
  }
}, 30000);
