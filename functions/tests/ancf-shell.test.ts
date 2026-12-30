import { it, expect } from 'bun:test';
import {
  createAncfShell,
  createSparseAncfShell,
  ancfShellModes,
  sparseAncfShellModes,
  ancfShellPoint,
  ancfShellLayerPoint,
  ancfShellMoment,
  ancfShellPointLoad,
  ancfShellResponse,
  sparseAncfShellResponse,
  stepAncfShell,
  stepSparseAncfShell,
  solveAncfShell,
  solveSparseAncfShell,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type AncfShellElement,
  type AncfShellOptions,
  type AncfShell,
  type SparseAncfShell,
} from '../src/index';

const iso = { young: 1.7e6, poisson: 0.25, density: 850, thickness: 0.08 };
const composite = {
  thickness: 0.03,
  density: 1300,
  angle: 0.37,
  orthotropic: {
    young1: 5e6,
    young2: 1.85e6,
    young3: 2.6e6,
    poisson12: 0.26,
    poisson13: 0.31,
    poisson23: 0.18,
    shear12: 1.4e6,
    shear13: 9e5,
    shear23: 0.69e6,
  },
};
const W = 0.58;
function panel(properties: Partial<AncfShellElement> = {}, clamp = false): AncfShellOptions {
  return {
    nodes: (
      [
        [0, 0],
        [1, 0],
        [1, W],
        [0, W],
      ] as const
    ).map(([x, y]) => ({
      position: [x, y, 0],
      gradientX: [1, 0, 0],
      gradientY: [0, 1, 0],
      gradientZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(clamp && x === 0),
    })),
    elements: [{ nodes: [0, 1, 2, 3], lengthX: 1, lengthY: W, layers: [iso], ...properties }],
  };
}
const max = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
const error = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  max(Array.from(a, (x, i) => x - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((s, x, i) => s + x * b[i]!, 0);
const cross = (a: number[], b: number[]) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return a[j]! * b[k]! - a[k]! * b[j]!;
  });
function affine(s: AncfShell | SparseAncfShell, A: number[][], b = [0, 0, 0]) {
  for (let i = 0; i < 48; i += 3)
    for (let k = 0; k < 3; k++)
      s.displacement[i + k] =
        dot(A[k]!, s.rest.slice(i, i + 3)) - s.rest[i + k]! + (i % 12 ? 0 : b[k]!);
}
it('reproduces exact affine strain, 3D constrained stress and elastic energy', () => {
  const s = createAncfShell(panel());
  const stretch = 1.12;
  affine(s, [
    [stretch, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  const p = ancfShellPoint(s, 0, 0.34, -0.6, -0.93),
    r = ancfShellResponse(s);
  const E = (stretch ** 2 - 1) / 2,
    mu = iso.young / 2.5,
    lambda = mu,
    stress = (lambda + 2 * mu) * E;
  expect(p.jacobian).toBeCloseTo(stretch, 13);
  expect(p.strain[0]![0]).toBeCloseTo(E, 13);
  expect(p.referenceStress[0]![0]).toBeCloseTo(stress, 8);
  expect(p.referenceStress[2]![2]).toBeCloseTo(lambda * E, 8);
  expect(p.cauchy[0]![0]).toBeCloseTo(stretch * stress, 8);
  expect(p.vonMises).toBeCloseTo(2 * mu * E, 8);
  expect(r.strainEnergy).toBeCloseTo(0.5 * stress * E * W * iso.thickness, 9);
  expect(r.internal[12]! + r.internal[24]!).toBeCloseTo(stretch * stress * W * iso.thickness, 8);
});
it('interpolates cubic reference curvature and rotates the entire laminate without stress', () => {
  const setup = panel({ layers: [iso, composite], midsurfaceOffset: -0.017 });
  const s = createSparseAncfShell({
    ...setup,
    nodes: setup.nodes.map((n) => {
      const x = n.position[0]!,
        y = n.position[1]!;
      return {
        ...n,
        position: [x, y, 0.2 * x ** 3 - 0.1 * y * y],
        gradientX: [1, 0, 0.6 * x * x],
        gradientY: [0, 1, -0.2 * y],
      };
    }),
  });
  const x = 0.27,
    y = 0.61 * W;
  const p = ancfShellPoint(s, 0, 2 * x - 1, 0.22, 1);
  expect(p.position[2]).toBeCloseTo(0.2 * x ** 3 - 0.1 * y * y + 0.055 - 0.017, 13);
  affine(
    s,
    [
      [0, -1, 0],
      [0, 0, -1],
      [1, 0, 0],
    ],
    [0.8, 1.2, -1]
  );
  const q = ancfShellPoint(s, 0, 2 * x - 1, 0.22, 1);
  expect(error(q.position, [0.8 - y, 1.2 - p.position[2]!, -1 + x])).toBeLessThan(1e-13);
  const r = sparseAncfShellResponse(s);
  expect(max(r.internal)).toBeLessThan(1e-9);
  expect(r.strainEnergy).toBeLessThan(1e-20);
  expect(q.cauchyVonMises).toBeLessThan(1e-8);
});
it('transfers the full moment and power of a force on the deformed outer face', () => {
  const s = createAncfShell(panel({ midsurfaceOffset: 0.019 }));
  affine(
    s,
    [
      [1, 0.06, 0.21],
      [0, 1, -0.1],
      [0.28, 0, 0.92],
    ],
    [0.71, 0, 0.54]
  );
  s.velocity.set(s.rest.map((_, i) => Math.sin(i)));
  const force = [-5, 4, 2],
    P = ancfShellPointLoad(s, 0, -0.51, 0.32, 1, force),
    p = ancfShellPoint(s, 0, -0.51, 0.32, 1);
  const F = [0, 0, 0],
    M = [0, 0, 0];
  for (let j = 0; j < 4; j++) {
    const i = 12 * j;
    const x = [0, 1, 2].map((k) => s.rest[i + k]! + s.displacement[i + k]!);
    const f = Array.from(P.slice(i, i + 3));
    const m = cross(x, f),
      couple = ancfShellMoment(s, j, P);
    for (const k of [0, 1, 2]) {
      F[k]! += f[k]!;
      M[k]! += m[k]! + couple[k]!;
    }
  }
  expect(error(F, force)).toBeLessThan(1e-13);
  expect(error(M, cross(p.position, force))).toBeLessThan(1e-13);
  expect(dot(P, s.velocity)).toBeCloseTo(dot(force, p.velocity), 13);
});
it('conserves laminate mass moments and stiffness under subdivision of identical plies', () => {
  const make = (split: boolean, formulation: 'section' | 'chrono-10' = 'section') =>
    createAncfShell(
      panel({
        layers: split
          ? [
              { ...iso, thickness: 0.03 },
              { ...iso, thickness: 0.05 },
            ]
          : [iso],
        integration: 'full',
        formulation,
        midsurfaceOffset: 0.021,
      })
    );
  const s = make(false),
    d = make(true),
    native = make(true, 'chrono-10');
  const p = s.rest.map((_, i) => (i % 12 === 11 ? 1 : 0)),
    v = p.map((_, i) => (i % 12 === 2 ? 1 : 0));
  const momentum = d.massMatrix.matvec(Array.from(p));
  const m = iso.density * W * iso.thickness;
  expect(d.totalMass).toBeCloseTo(m, 11);
  expect(dot(momentum, p)).toBeCloseTo(m * (0.021 ** 2 + 0.08 ** 2 / 12), 12);
  expect(dot(momentum, v)).toBeCloseTo(m * 0.021, 12);
  const u = s.rest.map((_, i) => 0.01 * Math.cos(i * 0.63));
  const r = ancfShellResponse(s, u),
    r2 = ancfShellResponse(d, u);
  expect(error(r.internal, r2.internal)).toBeLessThan(1e-9);
  expect(r.strainEnergy).toBeCloseTo(r2.strainEnergy, 10);
  expect(error(r.internal, ancfShellResponse(native, u).internal)).toBeGreaterThan(0.01);
  expect(ancfShellLayerPoint(d, 0, 0, 0, 0, 1).position[2]).toBeCloseTo(0.011, 14);
  expect(ancfShellLayerPoint(d, 0, 1, 0, 0, -1).position[2]).toBeCloseTo(0.011, 14);
});
it('linearizes the position and velocity terms of a dissipating orthotropic laminate', () => {
  const inputs = panel({ layers: [iso, { ...composite, alphaDamp: 0.01 }] });
  const s = createSparseAncfShell(inputs),
    d = createAncfShell(inputs);
  const z = new Float64Array(48);
  const u = z.map((_, i) => 0.005 * Math.sin(i * 0.71)),
    v = z.map((_, i) => 0.2 * Math.cos(i * 0.51));
  const dir = Array.from(z, (_, i) => Math.sin(i * 0.29));
  const a = sparseAncfShellResponse(s, u, v),
    b = ancfShellResponse(d, u, v);
  expect(a.materialPower).toBeGreaterThan(0);
  expect(error(a.internal, b.internal)).toBeLessThan(1e-10);
  const h = 2e-6,
    shift = (x: Float64Array, t: number) => x.map((y, i) => y + dir[i]! * t);
  const e = ancfShellResponse(d, u, z);
  expect(a.materialPower).toBeCloseTo(dot(a.internal, v) - dot(e.internal, v), 8);
  const E = (t: number) => ancfShellResponse(d, shift(u, t), z).strainEnergy;
  expect(Math.abs((E(h) - E(-h)) / (2 * h) - dot(e.internal, dir))).toBeLessThan(5e-5);
  for (const rate of [true, false]) {
    const derivative = (t: number) =>
      ancfShellResponse(d, rate ? u : shift(u, t), rate ? shift(v, t) : v).internal;
    const plus = derivative(h),
      minus = derivative(-h);
    const A = rate ? a.dampingMatrix : a.tangent,
      B = rate ? b.dampingMatrix : b.tangent;
    const exact = A.matvec(dir);
    expect(
      error(
        exact,
        B.map((r) => dot(r, dir))
      )
    ).toBeLessThan(1e-8);
    expect(
      error(
        exact,
        plus.map((x, i) => (x - minus[i]!) / (2 * h))
      ) / max(exact)
    ).toBeLessThan(1e-8);
  }
}, 30000);
it('detects an inverted interval between all quadrature and regular grid stations', () => {
  // dx/du=(u-.43)^2-.0002. No sampled station is in the negative interval.
  function distorted(epsilon: number) {
    const base = panel();
    return {
      ...base,
      nodes: base.nodes.map((n) => {
        const x = n.position[0]!;
        return {
          ...n,
          position: [x * (1 / 3 - 0.43 + 0.43 ** 2 + epsilon), n.position[1]!, 0],
          gradientX: [(x - 0.43) ** 2 + epsilon, 0, 0],
        };
      }),
    };
  }
  expect(() => createAncfShell(distorted(-0.0002))).toThrow(/ANCF shell/);
  const s = createAncfShell(panel()),
    narrow = createAncfShell(distorted(0.0002));
  expect(narrow.totalMass).toBeGreaterThan(0);
  for (const [i, n] of distorted(-0.0002).nodes.entries()) {
    s.displacement[12 * i] = n.position[0]! - s.rest[12 * i]!;
    s.displacement[12 * i + 3] = n.gradientX[0]! - 1;
  }
  expect(() => ancfShellResponse(s)).toThrow(/ANCF shell/);
});
it('resolves the analytical through-thickness gradient mode with consistent mass', () => {
  const setup = panel(),
    nodes = setup.nodes.map((n, i) => ({
      ...n,
      fixed: Array.from({ length: 12 }, (_, k) => i !== 0 || k !== 11),
    }));
  const h = iso.thickness,
    mu = iso.young / 2.5;
  const k = (3 * mu * W * h) / 9 + (mu * h ** 3 * (W + 1 / W)) / 36;
  const m = (iso.density * W * h ** 3) / 108;
  const f = Math.sqrt(k / m) / (2 * Math.PI);
  const d = createAncfShell({ ...setup, nodes }),
    s = createSparseAncfShell({ ...setup, nodes });
  expect(ancfShellModes(d)[0]!.frequency).toBeCloseTo(f, 8);
  expect(sparseAncfShellModes(s, 1).modes[0]!.frequency).toBeCloseTo(f, 8);
});
it('preserves uniform acceleration with dense backward Euler and sparse adaptive stages', () => {
  const options = { ...panel({ layers: [iso, composite] }), gravity: [0, 0, -9.81] };
  const d = createAncfShell(options),
    s = createSparseAncfShell(options);
  const dt = 0.002;
  stepAncfShell(d, dt);
  expect(stepAdaptive(s, dt).method).toBe('sdirk2');
  for (const i of [2, 14, 26, 38]) {
    expect(d.velocity[i]).toBeCloseTo(-9.81 * dt, 10);
    expect(s.velocity[i]).toBeCloseTo(-9.81 * dt, 10);
    expect(d.displacement[i]).toBeCloseTo(-9.81 * dt * dt, 10);
    expect(s.displacement[i]).toBeCloseTo(-0.5 * 9.81 * dt * dt, 10);
  }
}, 30000);
it('loads both scenario formats and rolls back failed solves after successful continuation', () => {
  const setup = panel({ layers: [iso, composite] }, true);
  for (const type of ['ancf-shell', 'sparse-ancf-shell'] as const) {
    const format = type === 'ancf-shell' ? 'json' : 'yaml';
    const s = loadContinuum(
      serializeContinuum({ version: 1, type, options: setup }, format),
      format
    );
    if (s.type !== 'ancf-shell' && s.type !== 'sparse-ancf-shell') throw Error(s.type);
    s.load[14] = 1;
    if (s.type === 'ancf-shell') solveAncfShell(s);
    else solveSparseAncfShell(s);
    const capture = () => [
      s.displacement.slice(),
      s.velocity.slice(),
      s.reaction.slice(),
      s.previousLoad.slice(),
      s.time,
    ];
    expect(s.reaction[2]! + s.reaction[38]!).toBeCloseTo(-1, 6);
    const before = capture();
    s.load[14] = 50;
    expect(() =>
      s.type === 'ancf-shell'
        ? solveAncfShell(s, { maxIterations: 1 })
        : solveSparseAncfShell(s, { maxIterations: 1 })
    ).toThrow();
    expect(capture()).toEqual(before);
    expect(() =>
      s.type === 'ancf-shell'
        ? stepAncfShell(s, 0.01, { maxIterations: 1 })
        : stepSparseAncfShell(s, 0.01, { maxIterations: 1 })
    ).toThrow();
    expect(capture()).toEqual(before);
    expect(() => stepAdaptive(s, 0.01, { initialStep: 0.005, maxAttempts: 1 })).toThrow();
    expect(capture()).toEqual(before);
  }
}, 30000);
it('validates topology, surface coordinates, material and support constraints', () => {
  for (const p of [
    { nodes: [0, 1, 2, 2] },
    { lengthX: 0 },
    { layers: [] },
    { layers: [{ ...iso, angle: NaN }] },
    { midsurfaceOffset: Infinity },
    { layers: [{ ...iso, poisson: 0.5 }] },
  ])
    expect(() => createAncfShell(panel(p))).toThrow();
  const setup = panel();
  expect(() =>
    createAncfShell({
      ...setup,
      nodes: setup.nodes.map((n) => ({ ...n, prescribed: Array<number>(12).fill(1) })),
    })
  ).toThrow();
  const s = createAncfShell(setup);
  expect(() => ancfShellLayerPoint(s, 0, 1, 0, 0)).toThrow();
  expect(() => ancfShellPoint(s, 0, 1.01, 0)).toThrow();
  expect(() => ancfShellPointLoad(s, 0, 0, 0, -1, [1, 0])).toThrow();
  expect(() => ancfShellMoment(s, 4)).toThrow();
});
