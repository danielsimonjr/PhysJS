import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createWagnerFrame,
  createSparseWagnerFrame,
  solveWagnerFrame,
  solveSparseWagnerFrame,
  stepWagnerFrame,
  stepSparseWagnerFrame,
  wagnerFrameResponse,
  sparseWagnerFrameResponse,
  wagnerFrameEnergy,
  wagnerFrameSection,
  wagnerFrameForces,
  setWagnerFrameLoads,
  createSparseWarpingFrame,
  serializeContinuum,
  loadContinuum,
  type WagnerFrameOptions,
  type WagnerBeamElement,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('fixtures/' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const a = 0.08,
  b = 0.04,
  area = 4 * a * b,
  L = 0.45,
  iy = (area * b * b) / 3,
  iz = (area * a * a) / 3;
const I4 = area * ((a ** 4 + b ** 4) / 5 + (2 * (a * b) ** 2) / 9);
const mat = {
  young: 62500,
  shear: 31250,
  area,
  density: 78.125,
  iy,
  iz,
  torsion: iy + iz,
  polarFourthMoment: I4,
  warpingConstant: 1e-13,
  warpingMass: 0,
};
const brace = {
  young: 1000,
  shear: 400,
  area: 0.4,
  density: 3,
  iy: 0.003,
  iz: 0.003,
  torsion: 0.005,
  polarFourthMoment: 0.0005,
  warpingConstant: 0.0005,
};
const exact = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const sparse = {
  ...exact,
  linear: { relativeTolerance: 1e-11, absoluteTolerance: 1e-13, maxRefinements: 3 },
};
const close = (u: ArrayLike<number>, v: ArrayLike<number>, eps = 1e-10) => {
  expect(u.length).toBe(v.length);
  expect(Math.max(...Array.from(u, (x, i) => Math.abs(x - v[i]!)))).toBeLessThan(eps);
};
function setup(n: number, restrained = false, spring = 0): WagnerFrameOptions {
  const nodes = Array.from({ length: n + 1 }, (_, i) => ({
    position: [(i * (restrained ? 1 : L)) / n, 0, 0],
    fixed: [restrained || !i, true, true, !i, true, true, restrained && !spring && !i],
    warpingSpring: i === 0 ? spring : 0,
  }));
  const elements = Array.from({ length: n }, (_, i) => ({
    ...(restrained ? brace : mat),
    up: [0, 1, 0],
    nodes: [i, i + 1],
  }));
  return { nodes, elements };
}
it('matches independent native ANCF axial traction and torque over large extension and twist ranges', () => {
  const s = createWagnerFrame(setup(1));
  const rows = read('chrono-wagner-sections');
  expect(rows).toHaveLength(30);
  for (const r of rows) {
    const u = r[0]!,
      k = r[1]!;
    s.displacement.set([k, L * u, 0, 0, L * k, 0, 0, k], 6);
    const c = wagnerFrameSection(s, 0, 0.5);
    close([c.force[0]!, c.moment[0]!], r.slice(2), 5e-13);
    close([c.equilibratedForce[0]!, c.equilibratedTorque], r.slice(2), 5e-13);
    expect(c.warpingTorque).toBeCloseTo(0, 12);
    expect(c.wagnerTorque + c.saintVenantTorque).toBeCloseTo(r[3]!, 12);
    expect(wagnerFrameEnergy(s).elastic).toBeCloseTo(L * c.elasticDensity, 11);
  }
});
const paths = read('chrono-wagner-paths');
it('reproduces native IGA free twist, contraction and sign reversal under proportional end loads', () => {
  for (const n of [1, 4])
    for (const mode of [0, 1]) {
      const s = n === 1 ? createWagnerFrame(setup(n)) : createSparseWagnerFrame(setup(n));
      const rows = paths.filter((r) => r[0] === n && r[1] === mode);
      expect(rows).toHaveLength(4);
      for (const r of rows) {
        s.load[7 * n] = r[3]!;
        s.load[7 * n + 3] = r[4]!;
        const report =
          s.type === 'wagner-frame'
            ? solveWagnerFrame(s, { ...exact, steps: 3 })
            : solveSparseWagnerFrame(s, { ...sparse, steps: 3 });
        expect(report.residual).toBeLessThan(5e-9);
        const [u, t] = [s.displacement[7 * n]!, s.displacement[7 * n + 3]!];
        close([u, t], r.slice(5, 7));
        close([s.reaction[0]!, s.reaction[3]!], [-r[3]!, -r[4]!], 5e-9);
        if (!mode) {
          const expected = Math.sqrt(1 - ((iy + iz) / area) * (t / L) ** 2) - 1;
          expect(u / L).toBeCloseTo(expected, 11);
        }
      }
    }
});
it('tracks a native axial transient and quantifies the different torsion interpolation under mesh refinement', () => {
  for (const mode of [2, 3]) {
    for (const n of [2, 4]) {
      const s = n === 2 ? createWagnerFrame(setup(n)) : createSparseWagnerFrame(setup(n));
      const rows = paths.filter((r) => r[0] === n && r[1] === mode);
      expect(rows).toHaveLength(5);
      let peak = 0;
      for (const r of rows) {
        const steps = r[2]! - Math.round(s.time / 0.002);
        s.load[7 * n] = r[3]!;
        s.load[7 * n + 3] = r[4]!;
        if (s.type === 'wagner-frame') stepWagnerFrame(s, 0.002 * steps, { ...exact, steps });
        else stepSparseWagnerFrame(s, 0.002 * steps, { ...sparse, steps });
        const u = s.displacement,
          t = u[7 * n + 3]!,
          v = s.velocity;
        peak = Math.max(peak, Math.abs(t - r[6]!));
        if (mode === 3) close([u[7 * n]!, t, v[7 * n]!, v[7 * n + 3]!], r.slice(5, 9), 4e-10);
      }
      if (mode === 2) {
        expect(peak).toBeGreaterThan(0.00001);
        expect(peak).toBeLessThan(n === 2 ? 0.039 : 0.01);
      }
    }
  }
}, 30000);
it('converges to analytical spring restraint and independent fixed-root shooting controls', () => {
  const refs = read('wagner-restraint');
  expect(refs).toHaveLength(34);
  for (const mode of [0, 1]) {
    const rows = refs.filter((r) => r[0] === mode),
      r = rows[0]!;
    let previous = Infinity;
    for (const n of [2, 4, 8, 16]) {
      const s = createSparseWagnerFrame(setup(n, true, r[2]!));
      s.load[7 * n + 3] = r[3]!;
      s.load[7 * n + 6] = r[4]!;
      const rep = solveSparseWagnerFrame(s, { ...sparse, steps: 3 });
      expect(rep.linear).toHaveLength(rep.iterations);
      expect(rep.residual).toBeLessThan(3e-10);
      let max = 0;
      for (const q of rows) {
        const x = q[1]!,
          i = Math.min(n - 1, Math.floor(n * x));
        const c = wagnerFrameSection(s, i, n * x - i);
        const [theta, k, B] = q.slice(5);
        max = Math.max(
          max,
          Math.abs(c.rotation[0]! - theta!),
          Math.abs(c.curvature[0]! - k!),
          Math.abs(c.equilibratedBimoment - B!)
        );
        expect(c.equilibratedTorque).toBeCloseTo(r[3]!, 8);
        if (n === 16) expect(Math.abs(c.bimoment - B!)).toBeLessThan(0.0044);
      }
      expect(max).toBeLessThan(previous * 0.25);
      previous = max;
    }
    expect(previous).toBeLessThan(1.1e-6);
  }
}, 30000);

it('differentiates energy and coupled nodal reactions in all world directions for a rotated member', () => {
  const opts = {
    nodes: [{ position: [0, 0, 0] }, { position: [0.6, 0.8, 0] }],
    elements: [{ ...brace, up: [0, 0, 1], nodes: [0, 1] }],
  };
  const d = createWagnerFrame(opts),
    s = createSparseWagnerFrame(opts);
  const u = Float64Array.from([
    0.01, -0.02, 0.016, 0.1, 0.24, -0.1, 0.45, 0.12, 0.04, -0.05, 0.78, 1.1, 0.08, 1.96,
  ]);
  const p = wagnerFrameResponse(d, u),
    q = sparseWagnerFrameResponse(s, u);
  close(p.internal, q.internal);
  for (let j = 0; j < u.length; j++) {
    const h = 2e-6;
    const at = (a: number) =>
      wagnerFrameResponse(
        d,
        u.map((x, i) => (i === j ? x + a : x))
      );
    const a = at(h),
      b = at(-h);
    const col = p.tangent.map((row) => row[j]!);
    close(col, p.tangent[j]!);
    close(
      col,
      col.map((_, k) => q.tangent.get(k, j))
    );
    close(
      col,
      a.internal.map((v, i) => (v - b.internal[i]!) / (2 * h)),
      5e-8
    );
    expect((a.elastic - b.elastic) / (2 * h)).toBeCloseTo(p.internal[j]!, 6);
  }
  const { polarFourthMoment, ...small } = opts.elements[0]!;
  expect(polarFourthMoment).toBe(brace.polarFourthMoment);
  const old = createSparseWarpingFrame({ ...opts, elements: [small] });
  const rest = sparseWagnerFrameResponse(s);
  close(old.stiffness.data, rest.tangent.data);
  close(old.mass.data, s.mass.data);
});
it('equilibrates line torque, section force and bimoment and reacts to a prescribed stretch', () => {
  const s = createWagnerFrame(setup(1, true));
  setWagnerFrameLoads(s, 0, { torqueDensity: [0.14, 0.22], bimomentDensity: [0.3, -0.15] });
  s.prescribed[7] = 0.12;
  s.load[10]! += 2;
  solveWagnerFrame(s, { steps: 4, ...exact });
  expect(s.reaction[3]).toBeCloseTo(-2.18, 9);
  const f = wagnerFrameForces(s)[0]!;
  const left = wagnerFrameSection(s, 0, 0),
    right = wagnerFrameSection(s, 0, 1);
  expect(left.equilibratedForce[0]).toBeCloseTo(-f[0]!, 10);
  expect(right.equilibratedForce[0]).toBeCloseTo(f[7]!, 10);
  expect(right.equilibratedBimoment).toBeCloseTo(f[13]!, 10);
  expect(left.equilibratedBimoment).toBeCloseTo(-f[6]!, 10);
  expect(right.equilibratedTorque).toBeCloseTo(2 - 0.15, 10);
  expect(left.equilibratedTorque).toBeCloseTo(2.18 + 0.3, 10);
  expect(right.axialGreenStrain).toBeCloseTo(0.1272, 12);
  expect(right.wagnerTorque).toBeGreaterThan(0);
});
it('preserves sparse storage, reads JSON/YAML and rolls back loads, velocity and reactions after late failures', () => {
  const opts = setup(3, true);
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-wagner-frame', options: opts }, format),
      format
    );
    if (s.type !== 'sparse-wagner-frame') throw new Error('Incorrect type');
    s.load[24] = 3;
    solveSparseWagnerFrame(s, { steps: 3, ...sparse });
    s.load[24] = 0;
    const E = () => {
      const { elastic, kinetic } = wagnerFrameEnergy(s);
      return elastic + kinetic;
    };
    const start = E();
    stepSparseWagnerFrame(s, 0.02, { steps: 4, ...sparse });
    expect(E()).toBeLessThan(start);
    expect(E()).toBeGreaterThan(0);
    s.prescribed[21] = -0.42;
    const snap = () => [
      s.time,
      ...s.displacement,
      ...s.velocity,
      ...s.reaction,
      ...s.load,
      ...s.previousLoad,
    ];
    const before = snap();
    expect(() => solveSparseWagnerFrame(s, { steps: 4 })).toThrow(/inverted/);
    expect(snap()).toEqual(before);
    expect(() => stepSparseWagnerFrame(s, 0.01, { steps: 4 })).toThrow(/inverted/);
    expect(snap()).toEqual(before);
  }
  const larger = createSparseWagnerFrame(setup(400, true));
  expect(sparseWagnerFrameResponse(larger).tangent.nnz).toBeLessThan(80 * 400);
});
it('rejects nonphysical moments, noncentered sections, free targets, collapse and mismatched states', () => {
  const opts = setup(1),
    e = opts.elements[0]!;
  for (const patch of [
    { polarFourthMoment: 0 },
    { polarFourthMoment: 1e-14 },
    { polarFourthMoment: NaN },
    { massCenter: [0.01, 0] },
  ]) {
    expect(() =>
      createWagnerFrame({ ...opts, elements: [{ ...e, ...patch } as WagnerBeamElement] })
    ).toThrow();
  }
  const s = createWagnerFrame(opts);
  expect(() => wagnerFrameResponse(s, new Float64Array(3))).toThrow(/length/);
  s.prescribed[7] = 0.2;
  expect(() => solveWagnerFrame(s)).toThrow(/fixed/);
  s.prescribed[7] = 0;
  s.displacement[7] = -L;
  expect(() => wagnerFrameEnergy(s)).toThrow(/inverted/);
  expect(() => stepWagnerFrame(s, 0)).toThrow();
});
