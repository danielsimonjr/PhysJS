import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createWarpingFrame,
  createSparseWarpingFrame,
  solveWarpingFrame,
  solveSparseWarpingFrame,
  stepWarpingFrame,
  stepSparseWarpingFrame,
  warpingFrameModes,
  sparseWarpingFrameModes,
  warpingFrameEnergy,
  warpingFrameSection,
  warpingFrameForces,
  setWarpingFrameLoads,
  serializeContinuum,
  loadContinuum,
  type FpmWarpingElement,
  type WarpingFrameInput,
  type WarpingFrameOptions,
} from '../src/index';
import { read, diagonal, model } from './fixtures/fpm-model';

const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
};
const options = { relativeTolerance: 1e-11, absoluteTolerance: 1e-13, maxIterations: 1000 };
const sector = { young: 800, warpingConstant: 0.12 / 800, warpingMass: 0.0004 };

function axial(n: number, c: number, length = 1, free = false) {
  const C = diagonal([800, 12, 8, 2, 1.2, 1]);
  C[0]![3] = C[3]![0] = c;
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * length) / n, 0, 0],
      fixed: [!i, true, true, !i, true, true, !i && !free],
    })),
    elements: Array.from({ length: n }, (_, i): FpmWarpingElement => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      ...sector,
      rigidityMatrix: C,
      massMatrix: diagonal([1, 1, 1, 0.016, 0.006, 0.01]),
    })),
  };
}

function tapered(n: number, distributed = true) {
  const base = model(n, 'equilibrated');
  const f = (t: number) => [0.4 - 0.5 * t, -0.03 + 0.07 * t, 0.02 + 0.05 * t];
  return {
    nodes: base.nodes.map((x, i) => ({
      ...x,
      fixed: Array<boolean>(7).fill(!i),
      ...(i === n ? { load: [0.5, -0.04, 0.01, 0.017, 0.015, -0.012, -0.002] } : {}),
    })),
    elements: base.elements.map((e, i): FpmWarpingElement => {
      const t = [i / n, (i + 1) / n];
      return {
        ...e,
        formulation: 'equilibrated',
        ...sector,
        ...(distributed
          ? {
              forceDensity: t.map(f),
              torqueDensity: t.map((x) => 0.011 - 0.02 * x),
              bimomentDensity: t.map((x) => -0.003 + 0.006 * x),
              loadCenter: [0.03, -0.01],
              loadSectorialCoordinate: 0.004,
            }
          : {}),
      };
    }),
    ...(distributed ? { gravity: [0.13, -0.07, 0.02] } : {}),
  };
}

it('matches signed extension–twist coupling in direct Chrono FPM and equivalent restrained Euler operators', () => {
  const rows = read('warping');
  expect(rows).toHaveLength(18);
  const ids = [0, 3, 6, 7, 10, 13];
  for (const r of rows) {
    const n = r[0]!,
      c = r[1]!;
    const f = createWarpingFrame(axial(1, c, 1 / n, true));
    f.load[7] = 0.7;
    f.load[10] = 0.018;
    solveWarpingFrame(f);
    close([f.displacement[7]!, f.displacement[10]!, 2 - (c * c) / 800], r.slice(2, 5), 1e-12);
    const cut = warpingFrameSection(f, 0, 0.31);
    close([cut.force[0]!, cut.moment[0]!, cut.bimoment], [0.7, 0.018, 0], 1e-10);
    const block = (A: typeof f.stiffness) => ids.flatMap((i) => ids.map((j) => A[i]![j]!));
    const K = r.slice(5, 41);
    close(block(f.stiffness), K, 1e-12 * Math.max(...K.map(Math.abs)));
    close(block(f.mass), r.slice(41), 1e-13);
  }
}, 30000);

it('approaches the analytical restrained solution and recovers the nonuniform axial strain', () => {
  const c = -32,
    alpha = c / 800,
    S = 2 - alpha * c,
    k = Math.sqrt(S / 0.12),
    T = 0.018 - 0.7 * alpha;
  const theta = (T / S) * (1 - Math.tanh(k) / k) - (0.002 / S) * (1 - 1 / Math.cosh(k));
  const rate = (T / S) * (1 - 1 / Math.cosh(k)) - ((0.002 * k) / S) * Math.tanh(k);
  let last = Infinity;
  for (const n of [1, 2, 4, 8]) {
    const d = createWarpingFrame(axial(n, c));
    d.load[7 * n] = 0.7;
    d.load[7 * n + 3] = 0.018;
    d.load[7 * n + 6] = -0.002;
    solveWarpingFrame(d);
    const error = Math.abs(theta - d.displacement[7 * n + 3]!);
    expect(error).toBeLessThan(last / 8);
    last = error;
    if (n === 8)
      close(
        [d.displacement[7 * n]!, d.displacement[7 * n + 3]!, d.displacement[7 * n + 6]!],
        [0.7 / 800 - alpha * theta, theta, rate],
        2e-7
      );
    for (const t of [0, 0.2, 0.6, 1]) {
      const x = warpingFrameSection(d, 0, t);
      close(
        [x.force[0]!, x.strain[0]!, x.saintVenantTorque, x.equilibratedTorque],
        [0.7, 0.7 / 800 - alpha * x.curvature[0]!, alpha * 0.7 + S * x.curvature[0]!, 0.018],
        1e-10
      );
    }
  }
}, 30000);

it('tracks both integration schemes against independent solutions on measured native operators', () => {
  const rows = read('warping-response');
  expect(rows).toHaveLength(26);
  for (const c of [-32, 30])
    for (const method of [0, 1, 2]) {
      const o = axial(2, c),
        d = createWarpingFrame(o),
        s = createSparseWarpingFrame(o);
      for (const f of [d, s]) {
        f.load[14] = 0.7;
        f.load[17] = 0.018;
        f.load[20] = -0.002;
      }
      for (const r of rows.filter((x) => x[1] === c && x[2] === method)) {
        if (!method) {
          solveWarpingFrame(d);
          solveSparseWarpingFrame(s, options);
        }
        const scheme = method === 1 ? 'backward-euler' : 'implicit-midpoint';
        while (Math.round(d.time / 0.002) < r[3]!) {
          if (Math.round(d.time / 0.002) === 6) for (const f of [s, d]) f.load.fill(0);
          stepWarpingFrame(d, 0.002, scheme);
          stepSparseWarpingFrame(s, 0.002, scheme, options);
        }
        const pick = (u: Float64Array) => [14, 17, 20].map((i) => u[i]!);
        for (const f of [d, s]) {
          const { elastic, kinetic } = warpingFrameEnergy(f);
          close(
            [...pick(f.displacement), ...pick(f.velocity), elastic + kinetic],
            r.slice(4),
            f === s ? 3e-9 : 1e-11
          );
        }
      }
    }
}, 30000);

it('converges to an independent shooting method for all six coupled channels, eccentric line loads and gravity', () => {
  const rows = readFileSync(new URL('./fixtures/fpm-warping-shooting.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(2);
  for (const r of rows) {
    let last = Infinity;
    for (const n of [2, 4, 8]) {
      const d = createWarpingFrame(tapered(n, !!r[0]));
      solveWarpingFrame(d);
      const u = [...d.displacement.slice(-7), -d.reaction[6]!];
      const error = Math.max(...u.map((x, i) => Math.abs(x - r[1 + i]!)));
      expect(error).toBeLessThan(last / 8);
      last = error;
      if (n === 8) close(u, r.slice(1), 1.6e-7);
      // End actions include the external bimoment density term.
      for (const [i, f] of warpingFrameForces(d).entries()) {
        const cut = warpingFrameSection(d, i, 1);
        close(
          [...cut.equilibratedForce, ...cut.equilibratedMoment, cut.equilibratedBimoment],
          [...f.slice(7, 10), f[10]! + d.elements[i]!.bimomentDensity[1]!, ...f.slice(11)],
          2e-11
        );
      }
    }
  }
}, 30000);

it('preserves local kinematics, virtual work, unforced rigid motion and self weight on live load changes', () => {
  const o = tapered(1),
    d = createWarpingFrame(o);
  const saved = d.load.slice();
  setWarpingFrameLoads(d, 0, {});
  const bare = createWarpingFrame({ ...tapered(1, false), gravity: o.gravity! });
  close(d.load, bare.load);
  const e = o.elements[0]!;
  setWarpingFrameLoads(d, 0, {
    forceDensity: e.forceDensity!,
    loadCenter: e.loadCenter!,
    loadSectorialCoordinate: e.loadSectorialCoordinate!,
    torqueDensity: e.torqueDensity!,
    bimomentDensity: e.bimomentDensity!,
  });
  close(d.load, saved);
  const at = (t: number) => warpingFrameSection(d, 0, t, 0.004);
  d.displacement.set([0.1, 0.2, -0.3, 0.04, 0.07, 0.05, 0, 0.1, 0.25, -0.37, 0.04, 0.07, 0.05, 0]);
  close(
    warpingFrameForces(d)[0]!,
    d.elements[0]!.distributed.map((x) => -x),
    1e-10
  );
  close([...at(0.37).strain, ...at(0.37).curvature], Array(6).fill(0));
  d.displacement.set(Array.from({ length: 14 }, (_, i) => 0.025 * Math.sin(i + 0.3)));
  const t = 0.43,
    h = 1e-5,
    cut = at(t),
    a = at(t - h),
    b = at(t + h);
  const grad = (x: number[], y: number[]) => x.map((v, i) => (v - y[i]!) / (2 * h));
  const dv = grad(b.displacement, a.displacement);
  close(
    [dv[0]!, dv[1]! - cut.rotation[2]!, dv[2]! + cut.rotation[1]!, ...grad(b.rotation, a.rotation)],
    [...cut.strain, ...cut.curvature],
    1e-9
  );
  expect(cut.warpingStress).toBeCloseTo(-0.004 * 800 * cut.twistRateGradient, 11);
  // Composite Simpson integration of strain energy and distributed external work.
  let stored = 0,
    work = 0;
  for (let i = 0; i <= 32; i++) {
    const t = i / 32,
      s = at(t),
      w = (i === 0 || i === 32 ? 1 : i % 2 ? 4 : 2) / 96;
    stored += w * s.elasticDensity;
    const density = (q: readonly (readonly number[])[], k: number) =>
      (1 - t) * q[0]![k]! + t * q[1]![k]!;
    const m = d.elements[0]!;
    const p = (1 - t) * m.bimomentDensity[0]! + t * m.bimomentDensity[1]!;
    work +=
      w *
      (p * s.curvature[0]! +
        s.displacement.reduce(
          (v, x, k) =>
            v + x * density(m.forceDensity, k) + s.rotation[k]! * density(m.momentDensity, k),
          0
        ));
  }
  expect(stored).toBeCloseTo(warpingFrameEnergy(d).elastic, 5);
  expect(work).toBeCloseTo(
    d.elements[0]!.distributed.reduce((v, x, i) => v + x * d.displacement[i]!, 0),
    7
  );
}, 30000);

it('matches modal and static response with mixed ordinary members across JSON and YAML', () => {
  const o = axial(2, 12);
  const legacy: WarpingFrameOptions = {
    nodes: o.nodes,
    elements: [
      {
        nodes: [1, 2],
        up: [0, 1, 0],
        young: 800,
        shear: 100,
        density: 1,
        area: 1,
        iy: 0.006,
        iz: 0.01,
        torsion: 0.02,
        warpingConstant: 0.12 / 800,
      },
    ],
  };
  const input: WarpingFrameInput = { ...legacy, elements: [o.elements[0]!, ...legacy.elements] };
  const d = createWarpingFrame(input);
  d.load[17] = 0.037;
  solveWarpingFrame(d);
  const modes = warpingFrameModes(d);
  for (const fmt of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-warping-frame', options: input }, fmt),
      fmt
    );
    if (s.type !== 'sparse-warping-frame') throw Error(s.type);
    s.load[17] = 0.037;
    solveSparseWarpingFrame(s, options);
    close(d.displacement, s.displacement);
    const sparse = sparseWarpingFrameModes(s, 2);
    close(
      sparse.modes.map((x) => x.frequency),
      modes.slice(0, 2).map((x) => x.frequency),
      1e-7
    );
    const before = s.displacement.slice();
    s.load.fill(0);
    expect(() =>
      stepSparseWarpingFrame(s, 0.01, 'implicit-midpoint', { maxIterations: 1 })
    ).toThrow();
    expect(s.time).toBe(0);
    expect(s.displacement).toEqual(before);
  }
}, 30000);

it('rejects incompatible torsion fields and invalid inertia and material declarations', () => {
  const o = axial(1, 12);
  for (const patch of [
    { formulation: 'chrono-10' },
    { warpingConstant: 0 },
    { young: -1 },
    { warpingMass: -0.1 },
    { warpingMass: undefined },
    { shearCenter: [0, 0] },
    { plasticity: {} },
    { endSection: { young: 120 } },
    { massMatrix: diagonal([1, 1, 1, 0.03, 0.006, 0.01]) },
  ]) {
    const member = { ...o.elements[0], ...patch } as FpmWarpingElement;
    expect(() => createWarpingFrame({ nodes: o.nodes, elements: [member] })).toThrow();
  }
  expect(() => createWarpingFrame(axial(1, 42))).toThrow();
  expect(() => warpingFrameSection(createWarpingFrame(o), 0, -0.1)).toThrow();
});
