import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createFrame,
  solveFrame,
  frameSection,
  createWarpingFrame,
  createSparseWarpingFrame,
  solveWarpingFrame,
  solveSparseWarpingFrame,
  stepWarpingFrame,
  stepSparseWarpingFrame,
  warpingFrameForces,
  warpingFrameEnergy,
  warpingFrameSection,
  warpingFrameModes,
  sparseWarpingFrameModes,
  serializeContinuum,
  loadContinuum,
  SparseSolveError,
  type WarpingBeamElement,
  type WarpingFrameOptions,
} from '../src/index';

const close = (a: ArrayLike<number>, b: ArrayLike<number>, tolerance = 1e-10) =>
  expect(Math.hypot(...Array.from(a, (x, i) => x - b[i]!))).toBeLessThan(tolerance);

const section = (GJ = 1, ECw = 0.25) => ({
  up: [0, 1, 0],
  young: 1024,
  shear: 128,
  density: 2,
  area: 1,
  iy: 0.002,
  iz: 0.004,
  torsion: GJ / 128,
  warpingConstant: ECw / 1024,
});

function bar(n: number, GJ = 1, ECw = 0.25, L = 1, root: 'fixed' | 'free' | 'simple' = 'fixed') {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(L * i) / n, 0, 0],
      fixed: [
        true,
        true,
        true,
        i === 0 || (i === n && root === 'simple'),
        true,
        true,
        i === 0 && root === 'fixed',
      ],
    })),
    elements: Array.from({ length: n }, (_, i) => ({ nodes: [i, i + 1], ...section(GJ, ECw) })),
  };
}

it('matches Chrono 10 free torsion, measured prestressed Euler tangents and shape integrals over 36 cases', () => {
  const matrix = readFileSync(new URL('./fixtures/chrono-warping.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  expect(matrix).toHaveLength(36);
  const ids = [3, 6, 10, 13];
  for (const r of matrix) {
    expect(r).toHaveLength(61);
    const L = r[0]!,
      S = r[1]!,
      H = r[2]!;
    expect(r[4]).toBeCloseTo(S, 11);
    const options = bar(1, S, H, L, 'free');
    const d = createWarpingFrame(options);
    d.load[10] = 0.01;
    solveWarpingFrame(d);
    expect(d.displacement[10]).toBeCloseTo(r[3]!, 11);
    expect(warpingFrameSection(d, 0, 0.27).bimoment).toBeCloseTo(0, 11);
    const K = ids.flatMap((i) => ids.map((j) => d.stiffness[i]![j]!));
    const M = ids.flatMap((i) => ids.map((j) => d.mass[i]![j]!));
    close(K, r.slice(5, 21), 1e-12 * Math.hypot(...K));
    close(K, r.slice(21, 37), 1e-12 * Math.hypot(...K));
    close(M, r.slice(37, 53), 1e-14);
    for (const [i, loading] of [
      { torqueDensity: [0.01, 0.002] },
      { bimomentDensity: [-0.004, 0.002] },
    ].entries()) {
      const f = createWarpingFrame({
        ...options,
        elements: [{ ...options.elements[0]!, ...loading }],
      });
      close(
        ids.map((j) => f.load[j]!),
        r.slice(53 + 4 * i, 57 + 4 * i),
        1e-16
      );
    }
  }
}, 30000);

it('recovers the cubic twist, signed stresses and equilibrated fields for linearly varying torque and bimoment', () => {
  // theta=b*x²+c*x³. With distributed generalized bimoment p, the
  // distributed torque is q=p'-GJ theta'' and the tip torque is T(1)-p(1).
  const S = 4,
    H = 0.25,
    b = 0.02,
    c = -0.007,
    p0 = -0.011,
    dp = 0.017;
  const options = bar(1, S, H);
  const torqueDensity = [dp - 2 * S * b, dp - S * (2 * b + 6 * c)];
  const bimomentDensity = [p0, p0 + dp];
  const f = createWarpingFrame({
    ...options,
    elements: [{ ...options.elements[0]!, torqueDensity, bimomentDensity }],
  });
  const T = (x: number) => S * (2 * b * x + 3 * c * x * x) - 6 * H * c;
  const B = (x: number) => H * (2 * b + 6 * c * x);
  f.load[10]! += T(1) - p0 - dp;
  f.load[13]! += B(1);
  solveWarpingFrame(f);
  close(f.displacement.slice(10), [b + c, 0, 0, 2 * b + 3 * c]);
  const loads = warpingFrameForces(f)[0]!;
  close(loads.slice(3, 7), [-T(0) + p0, 0, 0, -B(0)]);
  close(loads.slice(10), [T(1) - p0 - dp, 0, 0, B(1)]);
  close(f.reaction.slice(0, 7), loads.slice(0, 7));
  for (const x of [0, 0.12, 0.53, 0.98, 1]) {
    const omega = -0.002;
    const r = warpingFrameSection(f, 0, x, omega);
    close(
      [
        r.rotation[0]!,
        r.curvature[0]!,
        r.moment[0]!,
        r.bimoment,
        r.warpingTorque,
        r.equilibratedTorque,
        r.equilibratedBimoment,
      ],
      [b * x * x + c * x ** 3, 2 * b * x + 3 * c * x * x, T(x), B(x), -6 * H * c, T(x), B(x)]
    );
    close(
      [r.warpingDisplacement, r.warpingStress],
      [-omega * (2 * b * x + 3 * c * x * x), (-1024 * omega * B(x)) / H]
    );
    expect(r.elasticDensity).toBeCloseTo(0.5 * (S * r.curvature[0]! ** 2 + B(x) ** 2 / H), 13);
  }
  const exact =
    0.5 *
    (S * ((4 * b * b) / 3 + 3 * b * c + (9 * c * c) / 5) +
      H * (4 * b * b + 12 * b * c + 12 * c * c));
  expect(warpingFrameEnergy(f).elastic).toBeCloseTo(exact, 13);
});

it('converges to restrained and elastically supported torsion under independent end torque and bimoment', () => {
  const S = 4,
    H = 0.25,
    k = Math.sqrt(S / H);
  const T = 0.03,
    P = -0.002;
  const tip = (T / S) * (1 - Math.tanh(k) / k) + (P / S) * (1 - 1 / Math.cosh(k));
  const rate = (T / S) * (1 - 1 / Math.cosh(k)) + (P / (H * k)) * Math.tanh(k);
  const root = (T / k) * Math.tanh(k) + P / Math.cosh(k);
  const errors = [2, 4, 8, 16].map((n) => {
    const f = createWarpingFrame(bar(n, S, H));
    f.load[7 * n + 3] = T;
    f.load[7 * n + 6] = P;
    solveWarpingFrame(f);
    expect(f.reaction[3]).toBeCloseTo(-T, 10);
    const end = warpingFrameSection(f, n - 1, 1);
    close([end.equilibratedTorque, end.equilibratedBimoment], [T, P]);
    return [
      Math.abs(end.rotation[0]! - tip),
      Math.abs(end.curvature[0]! - rate),
      Math.abs(f.reaction[6]! + root),
    ];
  });
  for (let j = 0; j < 3; j++) {
    expect(errors[2]![j]! / errors[3]![j]!).toBeGreaterThan(13);
    expect(errors[3]![j]).toBeLessThan(1e-7);
  }
  const k0 = 0.8,
    o = bar(16, S, H, 1, 'free');
  const f = createWarpingFrame({
    ...o,
    nodes: o.nodes.map((node, i) => ({ ...node, warpingSpring: i === 0 ? k0 : 0 })),
  });
  f.load[7 * 16 + 3] = T;
  solveWarpingFrame(f);
  const A = (-k0 * T) / S / (k0 * Math.cosh(k) + H * k * Math.sinh(k));
  expect(f.displacement[6]).toBeCloseTo(T / S + A * Math.cosh(k), 7);
  expect(f.displacement[7 * 16 + 3]).toBeCloseTo(T / S + (A * Math.sinh(k)) / k, 7);
  expect(warpingFrameSection(f, 0, 0).equilibratedBimoment).toBeCloseTo(
    k0 * f.displacement[6]!,
    11
  );
});

it('keeps the other five section modes, gravity and reactions of an oblique shear-flexible frame', () => {
  const material = {
    ...section(),
    elasticAngle: -0.41,
    massAngle: 0.35,
    iyz: 0.0001,
    shearRigidity: [9, 14],
    shearCoupling: 2,
    massProduct: -0.0003,
    elasticCenter: [0.01, -0.012],
  };
  const { warpingConstant, ...beam } = material;
  const force = [0.005, -0.006, 0.001, 0.002, -0.001, 0];
  const nodes = [
    { position: [0.1, 0.2, 0], fixed: Array<boolean>(6).fill(true) },
    { position: [0.4, 0.6, 0], load: force, mass: 0.5 },
  ];
  const gravity = [0, -0.01, 0.003];
  const a = createFrame({ nodes, gravity, elements: [{ ...beam, nodes: [0, 1] }] });
  const b = createWarpingFrame({
    nodes: [
      { position: nodes[0]!.position, fixed: [...nodes[0]!.fixed!, false] },
      { position: nodes[1]!.position, load: [...force, 0], mass: 0.5 },
    ],
    gravity,
    elements: [{ ...beam, nodes: [0, 1], warpingConstant }],
  });
  solveFrame(a);
  solveWarpingFrame(b);
  close(a.displacement.slice(6), b.displacement.slice(7, 13));
  close(a.reaction.slice(0, 6), b.reaction.slice(0, 6));
  const s = frameSection(a, 0, 0.25),
    w = warpingFrameSection(b, 0, 0.25);
  for (const field of [
    'position',
    'displacement',
    'rotation',
    'curvature',
    'strain',
    'moment',
    'force',
  ] as const)
    close(s[field], w[field]);
  expect(s.elasticDensity).toBeCloseTo(w.elasticDensity, 12);
});

it('compares dense and sparse torsional modes to the simply supported dispersion relation', () => {
  const S = 4,
    H = 0.25;
  const o = bar(14, S, H, 1, 'simple');
  const m = warpingFrameModes(createWarpingFrame(o));
  const { modes, report } = sparseWarpingFrameModes(createSparseWarpingFrame(o), 2, {
    relativeTolerance: 1e-9,
  });
  expect(report.converged).toBe(true);
  for (const [j, mode] of modes.entries()) {
    const k = (j + 1) * Math.PI;
    const f = Math.sqrt((S * k * k + H * k ** 4) / (0.012 + (H / 512) * k * k)) / (2 * Math.PI);
    expect(Math.abs(mode.frequency / f - 1)).toBeLessThan(3e-5);
    expect(mode.frequency).toBeCloseTo(m[j]!.frequency, 7);
    expect(mode.shape).toHaveLength(7 * 15);
  }
});

it('retains the lower skyline of a slender chain for the default modal preconditioner', () => {
  const o = bar(32, 4, 0.25, 1, 'simple');
  const f = createSparseWarpingFrame(o);
  const { report, modes } = sparseWarpingFrameModes(f, 2, { relativeTolerance: 1e-9 });
  expect(report.shift).toBe(0);
  expect(report.iterations).toBeLessThan(30);
  for (const [i, v] of report.residuals.entries())
    expect(v).toBeLessThanOrEqual(report.tolerances[i]!);
  const k = Math.PI;
  const exact = Math.sqrt((4 * k * k + 0.25 * k ** 4) / (0.012 + (0.25 * k * k) / 512)) / (2 * k);
  expect(Math.abs(modes[0]!.frequency / exact - 1)).toBeLessThan(1e-7);
});

it('preserves free vibration energy with consistent inertia and rolls back a failed sparse iteration', () => {
  const o = bar(5);
  const d = createWarpingFrame(o),
    s = createSparseWarpingFrame(o);
  for (const f of [d, s]) {
    f.load[38] = 0.02;
    f.load[41] = -0.001;
  }
  solveWarpingFrame(d);
  const controls = { absoluteTolerance: 1e-13, relativeTolerance: 1e-11, maxIterations: 200 };
  const report = solveSparseWarpingFrame(s, controls);
  expect(report.residual).toBeLessThanOrEqual(report.tolerance);
  close(d.displacement, s.displacement, 1e-10);
  for (const f of [d, s]) f.load.fill(0);
  const E = warpingFrameEnergy(d).elastic;
  for (let i = 0; i < 10; i++) {
    stepWarpingFrame(d, 0.003);
    stepSparseWarpingFrame(s, 0.003, 'implicit-midpoint', controls);
  }
  close(d.displacement, s.displacement, 1e-9);
  close(d.velocity, s.velocity, 1e-8);
  close(d.reaction, s.reaction, 1e-8);
  for (const f of [d, s]) {
    const { kinetic, elastic } = warpingFrameEnergy(f);
    expect((kinetic + elastic) / E).toBeCloseTo(1, 8);
  }
  const before = structuredClone(s);
  expect(() => stepSparseWarpingFrame(s, 0.03, 'backward-euler', { maxIterations: 1 })).toThrow(
    SparseSolveError
  );
  for (const key of ['time', 'displacement', 'velocity', 'reaction'] as const)
    expect(s[key]).toEqual(before[key]);
  stepSparseWarpingFrame(s, 0.003, 'backward-euler', controls);
  stepWarpingFrame(d, 0.003, 'backward-euler');
  close(d.velocity, s.velocity, 1e-8);
  const { kinetic, elastic } = warpingFrameEnergy(s);
  expect(kinetic + elastic).toBeLessThan(E);
});

it('assembles only sparse global matrices and solves hundreds of repeated clamped spans', () => {
  const o = bar(320, 4, 0.25, 320);
  const nodes = o.nodes.map((node, i) => ({
    ...node,
    fixed: [true, true, true, i % 2 === 0, true, true, i % 2 === 0],
    load: [0, 0, 0, i % 2 ? 0.01 : 0, 0, 0, 0],
  }));
  const s = createSparseWarpingFrame({ ...o, nodes });
  expect(s.stiffness.rows).toBe(321 * 7);
  expect(s.stiffness.nnz).toBeLessThan(321 * 50);
  expect(s.mass.nnz).toBeLessThan(321 * 50);
  const report = solveSparseWarpingFrame(s);
  expect(report.iterations).toBeLessThanOrEqual(2);
  expect(s.displacement[10]).toBeCloseTo(0.01 / (2 * (12 * 0.25 + 1.2 * 4)), 13);
  expect(s.displacement[7 * 319 + 3]).toBeCloseTo(s.displacement[10]!, 13);
}, 30000);

it('round trips scenarios and rejects invalid restraints, eccentricity and warping parameters', () => {
  const o = bar(1);
  const e = {
    ...o.elements[0]!,
    torqueDensity: [0.01, 0.002],
    bimomentDensity: [-0.004, 0.002],
    warpingMass: 0.0002,
  };
  const options = { ...o, elements: [e] };
  for (const type of ['warping-frame', 'sparse-warping-frame'] as const)
    for (const fmt of ['json', 'yaml'] as const) {
      const f = loadContinuum(serializeContinuum({ version: 1, type, options }, fmt), fmt);
      if (f.type !== 'warping-frame' && f.type !== 'sparse-warping-frame') throw Error(f.type);
      expect(f.type).toBe(type);
      if (f.type === 'warping-frame') solveWarpingFrame(f);
      else solveSparseWarpingFrame(f);
      expect(warpingFrameSection(f, 0, 1).equilibratedBimoment).toBeCloseTo(0, 12);
      expect(f.reaction[3]).toBeCloseTo(-0.006, 12);
    }
  for (const props of [
    { warpingConstant: 0 },
    { warpingMass: NaN },
    { torqueDensity: [1] },
    { bimomentDensity: [NaN, 0] },
    { endSection: {} },
    { massCenter: [0.1, 0.2] },
    { shearCenter: [0, 0.05] },
  ]) {
    const bad: WarpingFrameOptions = { ...o, elements: [{ ...e, ...props } as WarpingBeamElement] };
    expect(() => createWarpingFrame(bad)).toThrow();
    expect(() => createSparseWarpingFrame(bad)).toThrow();
  }
  for (const node of [{ warpingSpring: -1 }, { fixed: [true] }, { load: [0, 0, 0, 0, 0, 0] }])
    expect(() =>
      createWarpingFrame({ ...options, nodes: [o.nodes[0]!, { ...o.nodes[1]!, ...node }] })
    ).toThrow();
  const f = createWarpingFrame(options);
  expect(() => warpingFrameSection(f, 0, 1.1)).toThrow();
  expect(() => warpingFrameSection(f, 1, 0.2)).toThrow();
  expect(() => warpingFrameSection(f, 0, 0.2, NaN)).toThrow();
  expect(() => stepWarpingFrame(f, 0)).toThrow();
});

it('holds prescribed slope, and distinguishes rotary and axial warping inertia', () => {
  const o = bar(1);
  const deactivated = { ...o, elements: [{ ...o.elements[0]!, warpingMass: 0 }] };
  const a = createWarpingFrame(o),
    b = createSparseWarpingFrame(deactivated);
  for (const f of [a, b]) f.displacement[6] = 0.01;
  solveWarpingFrame(a);
  solveSparseWarpingFrame(b);
  close(a.displacement, b.displacement);
  expect(a.displacement[6]).toBe(0.01);
  close(a.reaction, b.reaction);
  for (const f of [a, b]) {
    f.velocity[10] = 2;
    f.velocity[6] = f.velocity[13] = 2;
  }
  expect(warpingFrameEnergy(b).kinetic).toBeCloseTo((0.5 * 4 * 0.012) / 3, 13);
  expect(warpingFrameEnergy(a).kinetic - warpingFrameEnergy(b).kinetic).toBeCloseTo(
    (0.5 * 4 * 0.25) / 512,
    13
  );
});

it('replays the displacement-based reference pulse assembled from native operators', () => {
  const rows = readFileSync(
    new URL('./fixtures/warping-operator-response.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(','));
  expect(rows).toHaveLength(54);
  for (const method of ['implicit-midpoint', 'backward-euler'] as const) {
    const o = bar(4, 4, 0.25),
      a = createWarpingFrame(o),
      b = createSparseWarpingFrame(o);
    let step = 0;
    for (const s of [a, b]) {
      s.load[31] = 0.03;
      s.load[34] = -0.002;
    }
    for (const row of rows.filter((r) => r[0] === '4' && r[1] === method)) {
      while (step < Number(row[2])) {
        if (step === 6) {
          a.load.fill(0);
          b.load.fill(0);
        }
        stepWarpingFrame(a, 0.002, method);
        stepSparseWarpingFrame(b, 0.002, method, {
          absoluteTolerance: 1e-13,
          relativeTolerance: 1e-10,
        });
        step++;
      }
      for (const s of [a, b]) {
        const { kinetic, elastic } = warpingFrameEnergy(s);
        close(
          [
            s.displacement[31]!,
            s.displacement[34]!,
            s.velocity[31]!,
            s.velocity[34]!,
            kinetic + elastic,
          ],
          row.slice(3).map(Number),
          1e-10
        );
      }
    }
    expect(step).toBe(40);
  }
}, 30000);
