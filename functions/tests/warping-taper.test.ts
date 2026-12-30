import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createWarpingFrame,
  createSparseWarpingFrame,
  solveWarpingFrame,
  solveSparseWarpingFrame,
  stepWarpingFrame,
  stepSparseWarpingFrame,
  warpingFrameSection,
  warpingFrameForces,
  warpingFrameEnergy,
  warpingFrameModes,
  sparseWarpingFrameModes,
  setWarpingFrameLoads,
  solveSparseWagnerFrame,
  wagnerFrameSection,
  wagnerFrameForces,
  serializeContinuum,
  loadContinuum,
  type FpmWarpingElement,
  type WarpingBeamElement,
  type WarpingEndSection,
} from '../src/index';
const rows = (name: string) =>
  readFileSync(new URL('fixtures/' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(','));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(eps);
};
const diag = (d: number[]) => d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
const nodes = (n: number, L = 1) =>
  Array.from({ length: n + 1 }, (_, i) => ({
    position: [(i * L) / n, 0, 0],
    fixed: [true, true, true, !i, true, true, !i],
  }));
function model(mode: number, n: number) {
  const h = (x: number) => (mode % 2 ? 0.04 + 0.14 * x : 0.12 - 0.09 * x);
  const mu = (x: number) => 0.0004 - 0.0002 * x;
  const s = (x: number) => 1 + (mode === 2 ? 0.6 : mode === 3 ? -0.4 : 0) * x;
  const mass = (x: number) => 0.016 - 0.006 * x;
  const section = (x: number) => diag([1, 1, 1, mass(x), mass(x) / 2, mass(x) / 2]);
  const sectorial = (x: number) => ({
    warpingConstant: (h(x) * s(x) ** 2) / 800,
    warpingMass: mu(x) * s(x) ** 2,
  });
  const elements = Array.from({ length: n }, (_, i): FpmWarpingElement => {
    const a = i / n,
      b = (i + 1) / n;
    return {
      nodes: [i, i + 1],
      up: [0, 1, 0],
      young: 800,
      ...sectorial(a),
      endWarping: { ...sectorial(b), modeScale: s(b) / s(a) },
      rigidityMatrix: diag([800, 12, 8, 2, 1.2, 1]),
      massMatrix: section(a),
      endSection: { massMatrix: section(b) },
    };
  });
  return { nodes: nodes(n), elements };
}
const member: WarpingBeamElement = {
  nodes: [0, 1],
  up: [0, 1, 0],
  young: 800,
  area: 0.4,
  shear: 400,
  torsion: 0.005,
  iy: 0.002,
  iz: 0.004,
  density: 3,
  warpingConstant: 0.12 / 800,
};
const end: WarpingEndSection = { warpingConstant: 2.25 * member.warpingConstant, modeScale: 1.5 };
const ids = [3, 6, 10, 13];
it('matches native tapered bending plus tensile stiffness and scaled Chrono slope controls', () => {
  const reference = rows('chrono-warping-taper');
  expect(reference).toHaveLength(12);
  for (const row of reference) {
    const m = +row[0]!,
      n = +row[1]!,
      i = +row[2]!;
    const input = model(m, n),
      e = input.elements[i]!;
    const f = createWarpingFrame({ nodes: nodes(1, 1 / n), elements: [{ ...e, nodes: [0, 1] }] });
    const local = (A: typeof f.stiffness) => ids.flatMap((i) => ids.map((j) => A[i]![j]!));
    const r = row.slice(4).map(Number);
    expect(+row[3]!).toBeCloseTo(2, 12);
    close(local(f.stiffness), r.slice(32, 48), 3e-12);
    close(local(f.mass), r.slice(48), 2e-16);
    // Native FPM has finite shear rigidity and no mode-gradient term.
    if (m < 2) {
      close(local(f.stiffness), r.slice(0, 16), 2e-8);
      close(local(f.mass), r.slice(16, 32), 2e-11);
    }
  }
}, 30000);
const pcg = { maxIterations: 2000, relativeTolerance: 1e-10, absoluteTolerance: 1e-11 };
it('reproduces the static and released dynamic responses of the independently assembled blocks', () => {
  const ref = rows('warping-taper-response');
  expect(ref).toHaveLength(16);
  for (const sparse of [false, true]) {
    const create = sparse ? createSparseWarpingFrame : createWarpingFrame;
    let f = create(model(2, 2));
    for (const row of ref) {
      const n = +row[1]!,
        method = row[2]!,
        i = +row[3]!,
        tip = 7 * n;
      if (i < 2) {
        f = create(model(+row[0]!, n));
        f.load[tip + 3] = 0.31;
        f.load[tip + 6] = -0.024;
      }
      if (method === 'static') {
        if (f.type === 'warping-frame') solveWarpingFrame(f);
        else solveSparseWarpingFrame(f, pcg);
      } else {
        if (method !== 'implicit-midpoint' && method !== 'backward-euler') throw Error(method);
        while (Math.round(f.time / 0.002) < i) {
          if (Math.round(f.time / 0.002) === 6) f.load.fill(0);
          if (f.type === 'warping-frame') stepWarpingFrame(f, 0.002, method);
          else stepSparseWarpingFrame(f, 0.002, method, pcg);
        }
      }
      const en = warpingFrameEnergy(f);
      close(
        [
          f.displacement[tip + 3]!,
          f.displacement[tip + 6]!,
          f.velocity[tip + 3]!,
          f.velocity[tip + 6]!,
          en.elastic + en.kinetic,
        ],
        row.slice(4).map(Number),
        3e-8
      );
    }
  }
}, 30000);
it('converges to the independent continuum shooting solution and balances end actions', () => {
  const ref = rows('warping-taper-shooting');
  expect(ref).toHaveLength(4);
  for (const row of ref) {
    const m = +row[0]!;
    let coarse = Infinity;
    for (const n of [1, 4]) {
      const f = createWarpingFrame(model(m, n));
      f.load[7 * n + 3] = 0.31;
      f.load[7 * n + 6] = -0.024;
      solveWarpingFrame(f);
      const error = Math.abs(f.displacement[7 * n + 3]! - Number(row[2]!));
      expect(error).toBeLessThan(coarse);
      coarse = error;
      if (n === 4)
        close(
          [-f.reaction[6]!, f.displacement[7 * n + 3]!, f.displacement[7 * n + 6]!],
          row.slice(1).map(Number),
          0.002
        );
      for (const [j, a] of warpingFrameForces(f).entries())
        expect(warpingFrameSection(f, j, 1).equilibratedBimoment).toBeCloseTo(a[13]!, 10);
    }
  }
}, 30000);
it('differentiates sectorial amplitude even at constant twist rate, with correct stresses and energy', () => {
  const L = 1.6,
    k = 0.03,
    w = -0.024,
    a = 0.5 / L,
    H = 0.12;
  const f = createWarpingFrame({ nodes: nodes(1, L), elements: [{ ...member, endWarping: end }] });
  f.displacement[6] = k;
  f.displacement[10] = L * k;
  f.displacement[13] = k;
  for (const t of [0, 0.37, 1]) {
    const cut = warpingFrameSection(f, 0, t, w),
      r = cut.sectorial!,
      s = 1 + 0.5 * t;
    close(
      [cut.warpingDisplacement, cut.warpingStress, r.modeGradient, r.modeTorque],
      [-k * w * s, -800 * w * a * k, a * k, H * a * a * k]
    );
    close(
      [cut.shearCenterTorque, cut.warpingTorque, cut.bimoment, cut.equilibratedBimoment],
      [2 * k, 0, H * s * a * k, H * s * a * k]
    );
    close(
      [r.modeScale, r.warpingConstant, r.warpingMass],
      [s, s * s * member.warpingConstant, 3 * s * s * member.warpingConstant]
    );
    expect(cut.elasticDensity).toBeCloseTo(0.5 * (2 + H * a * a) * k * k, 13);
  }
  expect(warpingFrameEnergy(f).elastic).toBeCloseTo(0.5 * L * (2 + H * a * a) * k * k, 13);
});
it('uses both property gradients in torque and preserves line-load work when shifted axial loads vary', () => {
  for (const m of [member, model(0, 1).elements[0]!]) {
    const e = { ...m, endWarping: { ...end, young: 1150, warpingConstant: 0.001 } };
    const f = createWarpingFrame({ nodes: nodes(1), elements: [e] });
    const w = -0.017;
    // The endpoint values cancel. p(t) = w * (sB-1) * (fB-fA) * t * (1-t).
    setWarpingFrameLoads(f, 0, {
      loadSectorialCoordinate: w,
      forceDensity: [
        [-2, 0, 0],
        [3, 0, 0],
      ],
      bimomentDensity: [-2 * w, 4.5 * w],
    });
    const c = w * 0.5 * 5;
    close(
      ids.map((i) => f.load[i]!),
      [-c / 5, -c / 60, c / 5, -c / 60]
    );
    solveWarpingFrame(f);
    const t = 0.31,
      d = 1e-5,
      cut = warpingFrameSection(f, 0, t);
    const derivative =
      (warpingFrameSection(f, 0, t + d).bimoment - warpingFrameSection(f, 0, t - d).bimoment) /
      (2 * d);
    expect(cut.warpingTorque).toBeCloseTo(cut.sectorial!.modeTorque - derivative, 10);
    expect(cut.equilibratedTorque).toBeCloseTo(c * t * (1 - t), 11);
    expect(warpingFrameSection(f, 0, 1).equilibratedBimoment).toBeCloseTo(0, 10);
    setWarpingFrameLoads(f, 0, {});
    close(f.load, new Float64Array(14));
    expect(warpingFrameSection(f, 0, t).equilibratedTorque).toBeCloseTo(
      -warpingFrameForces(f)[0]![3]!,
      11
    );
  }
});
it('round trips the tapered profile and preserves sparse modes and nonlinear axial coupling', () => {
  const options = { nodes: nodes(1), elements: [{ ...member, endWarping: end }] };
  const dense = warpingFrameModes(createWarpingFrame(options));
  for (const fmt of ['json', 'yaml'] as const) {
    const f = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-warping-frame', options }, fmt),
      fmt
    );
    if (f.type !== 'sparse-warping-frame') throw Error(f.type);
    const r = sparseWarpingFrameModes(f, 1);
    expect(r.modes[0]!.frequency).toBeCloseTo(dense[0]!.frequency, 8);
    const w = loadContinuum(
      serializeContinuum(
        {
          version: 1,
          type: 'sparse-wagner-frame',
          options: {
            ...options,
            elements: [{ ...options.elements[0]!, polarFourthMoment: 0.0005 }],
          },
        },
        fmt
      ),
      fmt
    );
    if (w.type !== 'sparse-wagner-frame') throw Error(w.type);
    w.load[10] = 0.31;
    solveSparseWagnerFrame(w);
    const c = wagnerFrameSection(w, 0, 1);
    expect(c.sectorial!.modeScale).toBe(1.5);
    expect(c.wagnerTorque).toBeGreaterThan(0);
    expect(c.equilibratedBimoment).toBeCloseTo(wagnerFrameForces(w)[0]![13]!, 10);
  }
});
it('retains constant limits and rejects invalid endpoint data', () => {
  const plain = createWarpingFrame({ nodes: nodes(1), elements: [member] });
  const same = createWarpingFrame({
    nodes: nodes(1),
    elements: [{ ...member, endWarping: { warpingConstant: member.warpingConstant } }],
  });
  close(plain.stiffness.flat(), same.stiffness.flat());
  close(plain.mass.flat(), same.mass.flat());
  for (const bad of [
    { warpingConstant: 0 },
    { young: -2 },
    { modeScale: 0 },
    { modeScale: -1 },
    { modeScale: 1e-200 },
    { warpingMass: -1 },
    { modeScale: Infinity },
    { gradient: 1 },
  ]) {
    for (const e of [member, model(0, 1).elements[0]!]) {
      expect(() =>
        createWarpingFrame({
          nodes: nodes(1),
          elements: [{ ...e, endWarping: { ...end, ...bad } }],
        })
      ).toThrow();
    }
  }
});
