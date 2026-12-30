import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
} from '@danielsimonjr/mathts-functions';
import {
  cosseratFiberSectionResponse as point,
  cosseratFiberProperties as properties,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamMass,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  spatialBeamSection,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSparseSpatialBeam,
  solveSpatialBeam,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type CosseratFiberSection,
  type CosseratFiberResponse,
  type SparseSpatialBeam,
  type SpatialBeam,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-fiber-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
const mat = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
};
function mesh(c: number): CosseratFiberSection {
  let vertices: number[][] = [],
    triangles: number[][] = [];
  function quad(y: number, z: number, Y: number, Z: number) {
    const i = vertices.length;
    vertices.push([y, z], [Y, z], [Y, Z], [y, Z]);
    triangles.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
  }
  if (c === 0 || c === 3) quad(-0.08, -0.04, 0.08, 0.04);
  if (c === 1) quad(-0.063, -0.063, 0.097, 0.017);
  if (c === 2) {
    quad(-0.08, -0.04, 0, 0.04);
    quad(0, -0.04, 0.08, 0.04);
  }
  if (c === 4) {
    vertices = [
      [-0.065, -0.032],
      [0.09, -0.05],
      [0.019, 0.063],
    ];
    triangles = [[0, 1, 2]];
  }
  if (c === 5) {
    quad(-0.08, -0.04, 0.08, -0.024);
    quad(-0.019, -0.024, 0.019, 0.039);
    quad(-0.064, 0.039, 0.064, 0.052);
  }
  const materials =
    c === 2 || c === 3
      ? vertices.map((_v, i) => {
          const t = c === 2 ? Number(i >= 4) : i / 3;
          return { young: 39000 + 47000 * t, shear: 32000 - 14000 * t };
        })
      : [{ young: 62500, shear: 25000 }];
  return { vertices, triangles, materials };
}
const material = { young: 62500, shear: 25000, yield: 1000 };
const zero = [0, 0, 0, 0, 0, 0];
const exact = { relativeTolerance: 1e-11, absoluteTolerance: 1e-11 };
const nodes = (x: number[], fixed = false) =>
  x.map((t, i) => ({ position: [t, 0, 0], fixed: Array<boolean>(6).fill(i === 0 || fixed) }));
function close(a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-11) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
}
function rectangle(n: number): CosseratFiberSection {
  const vertices: number[][] = [],
    triangles: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const y = 0.08 * ((2 * i) / n - 1);
    vertices.push([y, -0.04], [y, 0], [y, 0.04]);
    if (i) {
      const j = 3 * i - 3;
      triangles.push(
        [j, j + 3, j + 4],
        [j, j + 4, j + 1],
        [j + 2, j + 4, j + 5],
        [j + 2, j + 1, j + 4]
      );
    }
  }
  return { vertices, triangles, materials: [material] };
}

it('matches ChElasticityCosseratMesh on five meshes and checks a graded triangle against exact barycentric moments', () => {
  const data = read('sections');
  expect(data.length).toBe(54);
  for (const r of data) {
    const c = r[0]!,
      p = point(mesh(c), r.slice(2, 8));
    if (c !== 3) close(p.stress, r.slice(8));
    else if (r[1] === 4) {
      // Native interpolation of vertex stresses gives a nonreciprocal tangent.
      expect(r[8]).toBeCloseTo(8.02133333333333, 12);
      expect(p.stress[0]).toBeCloseTo(2.67377777777778, 12);
      expect(p.tangentMatrix[4]![0]).toBe(p.tangentMatrix[0]![4]);
    }
    for (let i = 0; i < 6; i++)
      expect(p.tangentMatrix.map((row) => row[i]!)).toEqual(p.tangentMatrix[i]!);
    const f = p.fibers.reduce(
      (s, v) => s + v.area * v.stress.reduce((a, x, i) => a + x * v.strain[i]!, 0),
      0
    );
    expect(p.elastic).toBeCloseTo(0.5 * f, 10);
  }
  // On y,z>=0, y+z<=1 the linear moduli are E=2+3y+5z and G=1+2y+4z.
  const q = point(
    {
      vertices: [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      triangles: [[0, 1, 2]],
      materials: [
        { young: 2, shear: 1 },
        { young: 5, shear: 3 },
        { young: 7, shear: 5 },
      ],
    },
    zero
  );
  expect(q.fibers).toHaveLength(6);
  const factorial = (a: number): number => (a ? a * factorial(a - 1) : 1);
  const I = (i: number, j: number) => (factorial(i) * factorial(j)) / factorial(2 + i + j);
  const E = (i: number, j: number) => 2 * I(i, j) + 3 * I(i + 1, j) + 5 * I(i, j + 1);
  const G = (i: number, j: number) => I(i, j) + 2 * I(i + 1, j) + 4 * I(i, j + 1);
  close(q.tangentMatrix.flat(), [
    E(0, 0),
    0,
    0,
    0,
    E(0, 1),
    -E(1, 0),
    0,
    G(0, 0),
    0,
    -G(0, 1),
    0,
    0,
    0,
    0,
    G(0, 0),
    G(1, 0),
    0,
    0,
    0,
    -G(0, 1),
    G(1, 0),
    G(0, 2) + G(2, 0),
    0,
    0,
    E(0, 1),
    0,
    0,
    0,
    E(0, 2),
    -E(1, 1),
    -E(1, 0),
    0,
    0,
    0,
    -E(1, 1),
    E(2, 0),
  ]);
}, 30000);

it('replays 264 native axial material calls and integrates the same mixed bending histories and energies', () => {
  const rows = read('yield');
  expect(rows).toHaveLength(264);
  for (const hard of [0, 1]) {
    const H = hard * 7500,
      B = hard * 3750;
    const section = {
      ...mesh(0),
      materials: [{ ...material, hardening: H, kinematicHardening: B }],
    };
    let state: CosseratFiberResponse | undefined;
    for (let j = 0; j < 22; j++) {
      const step = rows.filter((r) => r[0] === hard && r[5] === j),
        r = step[0]!;
      state = point(section, [r[6]!, 0, 0, 0, r[7]!, r[8]!], state);
      let N = 0,
        My = 0,
        Mz = 0,
        D = 0,
        S = 0;
      for (const q of step) {
        const f = state.fibers[q[1]!]!;
        close([f.y, f.z, f.area], q.slice(2, 5));
        close([f.stress[0]!, f.plasticStrain, f.accumulated], q.slice(9));
        const a = q[4]!,
          v = a * q[9]!;
        N += v;
        My += q[3]! * v;
        Mz -= q[2]! * v;
        D += 1000 * a * q[11]!;
        S += 0.5 * a * (B * q[10]! ** 2 + H * q[11]! ** 2);
      }
      close(state.stress, [N, 0, 0, 0, My, Mz]);
      close([state.dissipation, state.hardening], [D, S]);
    }
  }
}, 30000);

it('matches native elastic motion for a composite midpoint beam and a multi-triangle flanged spline', () => {
  const data = read('motion');
  expect(data.length).toBe(72);
  let m: SparseSpatialBeam | SpatialBeam | undefined;
  for (const r of data) {
    if (r[3] === 1) {
      const cosserat = { momentRule: 'average' as const, fiberSection: mesh(r[2]!) };
      m =
        r[0] === 1
          ? createSpatialBeam({
              nodes: nodes([0, 0.5, 1]),
              elements: [0, 1].map((i) => ({ ...mat, nodes: [i, i + 1], cosserat })),
            })
          : createSparseSpatialBeam({
              nodes: nodes([0, 0.25, 0.75, 1]),
              elements: [
                {
                  ...mat,
                  nodes: [0, 1, 2, 3],
                  cosserat: {
                    ...cosserat,
                    spline: { degree: 2, rotationRule: 'span-log', massRule: 'equal' },
                  },
                },
              ],
            });
    }
    if (!m) throw Error('Invalid native input');
    const load = r[4]!;
    m.load.set(
      [0.85, -0.11, 0.069].map((x) => load * x),
      m.mass.length - 6
    );
    m.localTorque.set(
      [0.002, -0.001, 0.003].map((x) => load * x),
      m.localTorque.length - 3
    );
    if (m.type === 'spatial-beam') stepSpatialBeam(m, 0.002, exact);
    else stepSparseSpatialBeam(m, 0.002, exact);
    close(m.displacement.slice(-3), r.slice(5, 8), 2.7e-8);
    close(m.rotation.slice(-4), r.slice(8, 12), 1.4e-7);
    close(m.velocity.slice(-6, -3), r.slice(12, 15), 9e-7);
    close(m.velocity.slice(-3), r.slice(15), 1.1e-5);
  }
}, 30000);

it('converges through progressive yielding and leaves self-equilibrated stresses after unloading a rectangle', () => {
  const E = 62500,
    c = 0.08,
    b = 0.08,
    Y = 1000,
    EI = (E * b * (2 * c) ** 3) / 12;
  const ky = Y / (E * c),
    k = 3.37 * ky;
  const M = b * c * c * Y * (1 - (ky / k) ** 2 / 3);
  let last = 1;
  for (const n of [2, 4, 8, 16, 32]) {
    const shape = rectangle(n);
    const p = point(shape, [0, 0, 0, 0, 0, k]);
    const error = Math.abs(p.stress[5]! - M);
    expect(error).toBeLessThan(last);
    last = error;
    close(p.stress.slice(0, 5), [0, 0, 0, 0, 0]);
    const kr = k - p.stress[5]! / EI;
    const r = point(shape, [0, 0, 0, 0, 0, kr], p);
    close(r.stress, zero);
    close(r.elasticStrain, zero);
    expect(r.dissipated).toBe(0);
    expect(r.elastic).toBeGreaterThan(0.008);
    expect(p.elastic - r.elastic).toBeCloseTo(0.5 * (k - kr) ** 2 * EI, 11);
    expect(r.fibers.some((f) => f.stress[0]! > 100)).toBe(true);
    expect(r.fibers.some((f) => f.stress[0]! < -100)).toBe(true);
  }
  expect(last).toBeLessThan(1.6e-5);
}, 30000);

it('integrates centroidal and product inertia from the triangle geometry with either nodal or distributed mass', () => {
  const section = {
    vertices: [
      [0, 0],
      [0.3, 0],
      [0, 0.12],
    ],
    triangles: [[0, 2, 1]],
    materials: [material],
  };
  const p = properties(section, 50),
    mass = (50 * 0.3 * 0.12) / 2;
  expect(p.area).toBeCloseTo(0.018, 13);
  close(p.massCenter!, [0.1, 0.04]);
  close(p.massInertia!, [(mass * 0.12 ** 2) / 18, (mass * 0.3 ** 2) / 18]);
  expect(p.massProduct).toBeCloseTo((-mass * 0.3 * 0.12) / 36, 13);
  for (const spline of [false, true]) {
    const m = createSpatialBeam({
      nodes: nodes(spline ? [0, 0.5, 1] : [0, 1]),
      elements: [
        {
          ...p,
          up: [0, 1, 0],
          nodes: spline ? [0, 1, 2] : [0, 1],
          cosserat: {
            ...p.cosserat,
            ...(spline && { spline: { degree: 2, massRule: 'consistent' } }),
          },
        },
      ],
    });
    const f = spatialBeamMass(m, [1, 0, 0]).gravity;
    const total = zero.map((_, k) => f.reduce((a, x, i) => a + (i % 6 === k ? x : 0), 0));
    close(total, [mass, 0, 0, 0, 0.04 * mass, -0.1 * mass]);
  }
}, 30000);

it('differentiates partially yielded composite sections and the finite-rotation beam with both moment rules', () => {
  const section: CosseratFiberSection = {
    ...mesh(0),
    materialRule: 'triangle',
    materials: [
      { ...material, hardening: 2500, kinematicHardening: 1250 },
      { young: 36200, shear: 17400 },
    ],
  };
  for (const rule of ['average', 'variational'] as const) {
    const o = {
      nodes: nodes([0, 0.5, 1]),
      elements: [
        {
          ...mat,
          nodes: [0, 1, 2],
          cosserat: { momentRule: rule, fiberSection: section, spline: { degree: 2 as const } },
        },
      ],
    };
    const m = createSpatialBeam(o),
      s = createSparseSpatialBeam(o);
    for (let i = 0; i < 3; i++) {
      m.displacement.set([0.002 * i, 0.006 * i, -0.003 * i], 3 * i);
      m.rotation.set(axis([0.6, 0, 0.8], 0.29 * (i - 1)), 4 * i);
    }
    s.rotation.set(m.rotation);
    s.displacement.set(m.displacement);
    const a = spatialBeamResponse(m),
      b = sparseSpatialBeamResponse(s);
    close(a.internal, b.internal);
    close(a.plasticHistory, b.plasticHistory);
    expect(a.dissipated).toBeGreaterThan(0);
    expect(m.plasticHistory.some(Boolean)).toBe(false);
    const h = 1e-7;
    for (let j = 0; j < 18; j++) {
      function trial(t: number) {
        const u = m.displacement.slice(),
          q = m.rotation.slice(),
          node = Math.floor(j / 6),
          k = j % 6;
        if (k < 3) u[node * 3 + k]! += t;
        else {
          const v = [0, 0, 0];
          v[k - 3] = 1;
          q.set(mul(axis(v, t), Array.from(m.rotation.slice(4 * node, 4 * node + 4))), 4 * node);
        }
        return spatialBeamResponse(m, u, q);
      }
      const p = trial(h),
        r = trial(-h),
        slope = p.internal.map((x, i) => (x - r.internal[i]!) / (2 * h));
      close(
        a.tangent.map((v) => v[j]!),
        slope,
        4e-6
      );
      close(
        b.tangent.matvec(zero.concat(zero, zero).map((_, i) => (i === j ? 1 : 0))),
        slope,
        4e-6
      );
      if (rule === 'variational') {
        const potential = (r: typeof p) => r.elastic + r.dissipated + r.hardening;
        expect(Math.abs((potential(p) - potential(r)) / (2 * h) - a.internal[j]!)).toBeLessThan(
          3e-7
        );
      }
    }
  }
}, 30000);

it('preserves general and fiber histories of different widths across spans, solver changes, JSON/YAML and adaptive rollback', () => {
  const hard = { ...material, hardening: 3500 };
  const root = {
    ...mat,
    nodes: [0, 1],
    shearRigidity: [40, 24],
    cosserat: { plasticity: { yield: [8, 1, 1, 1, 1, 1] } },
  };
  const section = { ...mesh(4), materials: [hard] };
  const spline = {
    ...mat,
    nodes: [1, 2, 3, 4],
    cosserat: {
      fiberSection: section,
      spline: { degree: 2 as const, massRule: 'consistent' as const },
    },
  };
  const end = {
    ...mat,
    nodes: [4, 5],
    cosserat: {
      historyRule: 'velocity-predictor' as const,
      fiberSection: { ...mesh(0), materials: [hard], quadrature: 6 as const },
    },
  };
  const x = [0, 1, 1.25, 1.75, 2, 3];
  const setup = { nodes: nodes(x, true), elements: [root, spline, end] };
  const d = createSpatialBeam(setup);
  for (const [i, a] of x.entries()) d.prescribed[6 * i] = 0.022 * a;
  solveSpatialBeam(d, { steps: 3 });
  expect(d.plasticHistory.length).toBe(12 + 2 * 2 * 2 * 3 + 2 * 12);
  expect(d.plasticHistory[0]).toBeCloseTo(0.012, 12);
  const dp = (62500 * (0.022 - 0.016)) / 66000;
  close(d.plasticHistory.slice(12), Array(48).fill(dp));
  expect(() => spatialBeamSection(d, 1, 0.5)).toThrow(/Gauss/);
  const station = d.elements[1]!.spline!.stations[0]!;
  const state = spatialBeamSection(d, 1, station.t).cosserat!;
  close(state.accumulated, [dp, dp, dp]);
  for (const format of ['json', 'yaml'] as const) {
    const checkpoint = spatialBeamCheckpoint(d);
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...setup, checkpoint } },
        format
      ),
      format
    );
    if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
    expect(spatialBeamCheckpoint(s)).toEqual(checkpoint);
    for (const [i, a] of x.entries()) s.prescribed[6 * i] = -0.02 * a;
    const saved = spatialBeamCheckpoint(s);
    expect(() => stepAdaptive(s, 0.002, { maxAttempts: 1, initialStep: 0.001 })).toThrow(
      AdaptiveStepError
    );
    expect(spatialBeamCheckpoint(s)).toEqual(saved);
    const report = stepAdaptive(s, 0.002, {
      maxStep: 0.001,
      relativeTolerance: 0.1,
      strainTolerance: 1,
    });
    expect(report.method).toBe('backward-euler');
    expect(s.plasticHistory[12]).toBeLessThan(0);
    expect(s.plasticHistory[15]).toBeGreaterThan(dp);
    const before = spatialBeamCheckpoint(s);
    const bad = Array.from(before.plasticHistory);
    bad[15] = 0;
    expect(() => restoreSpatialBeam(s, { ...before, plasticHistory: bad })).toThrow(/fiber/);
    expect(spatialBeamCheckpoint(s)).toEqual(before);
  }
}, 30000);

it('balances a real tip moment after unloading and rolls back a failed nonlinear trial', () => {
  const p = properties(rectangle(12), 78.125);
  const m = createSparseSpatialBeam({
    nodes: nodes([0, 0.5, 1]),
    elements: [0, 1].map((i) => ({ ...p, nodes: [i, i + 1], up: [0, 1, 0] })),
  });
  m.load[17] = 0.45;
  solveSparseSpatialBeam(m, { steps: 5, ...exact });
  expect(m.reaction[5]).toBeCloseTo(-0.45, 10);
  const a = sparseSpatialBeamResponse(m);
  expect(a.dissipation).toBeGreaterThan(0.025);
  const k = a.elements[0]!.cosserat!.strain[5]!;
  m.load[17] = 0;
  solveSparseSpatialBeam(m, exact);
  close(m.reaction, Array(18).fill(0), 1e-9);
  const after = sparseSpatialBeamResponse(m);
  expect(after.elements[0]!.cosserat!.strain[5]).toBeCloseTo(k - 0.45 / (62500 * p.iz), 9);
  expect(after.dissipation).toBeCloseTo(a.dissipation, 10);
  expect(Math.abs(m.displacement[8]!)).toBeLessThan(1e-10);
  m.load[17] = -1;
  const saved = spatialBeamCheckpoint(m);
  expect(() => stepSparseSpatialBeam(m, 0.04, { maxIterations: 1, ...exact })).toThrow();
  expect(spatialBeamCheckpoint(m)).toEqual(saved);
}, 30000);

it('rejects invalid meshes, materials, contradictory laws and inadmissible histories', () => {
  const o = mesh(0),
    C = { ...o, materials: [material] };
  for (const option of [
    { triangles: [] },
    { vertices: [] },
    { materials: [] },
    { triangles: [[0, 1, 1]] },
    { triangles: [[0, 1, 7]] },
    {
      vertices: [
        [0, 0],
        [1, 1],
        [2, 2],
      ],
      triangles: [[0, 1, 2]],
    },
    {
      triangles: [
        [0, 1, 2],
        [2, 0, 1],
      ],
    },
    { materials: [{ young: 0, shear: 1 }] },
    { materials: [{ young: 1, shear: 1, hardening: 2 }] },
    { materials: [material, { young: 1, shear: 1 }, material, material] },
    { materialRule: 'bad' },
    { quadrature: 4 },
  ])
    expect(() => point({ ...C, ...option } as CosseratFiberSection, zero)).toThrow();
  const setup = {
    nodes: nodes([0, 1]),
    elements: [
      {
        ...mat,
        nodes: [0, 1],
        cosserat: { fiberSection: C, plasticity: { yield: [1, 1, 1, 1, 1, 1] } },
      },
    ],
  };
  expect(() => createSpatialBeam(setup)).toThrow(/fiberSection/);
  expect(() => point(o, zero, { plasticStrain: zero, accumulated: [1, ...zero.slice(1)] })).toThrow(
    /fiber/
  );
  expect(() => point(C, zero, { plasticStrain: [1, ...zero.slice(1)], accumulated: zero })).toThrow(
    /fiber/
  );
  expect(() => point(C, [NaN, ...zero.slice(1)])).toThrow();
  expect(() => properties(o, -1)).toThrow();
});
