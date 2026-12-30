import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  mooneyRivlin,
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  solidStressAt,
  chronoHexaEASForces,
  hexaFaceForces,
  solidModes,
  sparseSolidModes,
  solveSolid,
  solveSparseSolid,
  stepSolid,
  stepSparseSolid,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type SolidOptions,
  type HexaStrainRule,
} from '../src/index';

const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-rubber-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const fields = read('fields'),
  scaled = read('scaled');
const cube = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const tetra = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0, 0],
  [0.5, 0.5, 0],
  [0, 0.5, 0],
  [0, 0, 0.5],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
];
const brick = {
  type: 'hexa' as const,
  nodes: cube.map((_, i) => i),
  density: 1000,
  ...mooneyRivlin(56000, 14000),
};
const material = 'mooney-rivlin' as const;
const find = (shape: number, p: number, rows = fields) =>
  rows.filter((r) => r[0] === shape && r[2] === p);
const vector = (rows: number[][], k: number) => rows.flatMap((r) => r.slice(k, k + 3));
const displacement = (shape: number, p: number) => Float64Array.from(vector(find(shape, p), 7));
const direction = (n: number) => Array.from({ length: n }, (_, i) => Math.cos(0.193 * (i + 1)));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((v, x, i) => v + x * b[i]!, 0);
const peak = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-9) => {
  expect(a.length).toBe(b.length);
  expect(peak(Array.from(a, (v, i) => v - b[i]!))).toBeLessThan(tol);
};
function reference(shape: number, enhancedStrain: HexaStrainRule = 'chrono-10'): SolidOptions {
  const rows = find(shape, 0);
  const nodes = rows.map((r) => ({
    position: r.slice(4, 7),
    fixed: Array<boolean>(3).fill([0, 3, 4, 7].includes(r[3]!)),
  }));
  const c01 = rows[0]![1] === 0 ? 14000 : 56000;
  return {
    nodes,
    material,
    massModel: 'consistent',
    elements: [{ ...brick, ...mooneyRivlin(70000 - c01, c01), enhancedStrain }],
  };
}

it('recovers the isochoric shear invariant, normal stress differences and quadratic pressure law', () => {
  const g = 0.63,
    K = 3100000;
  for (const c01 of [0, 14000, 70000])
    for (const n of [4, 10, 8]) {
      const points = n === 8 ? cube : tetra.slice(0, n);
      const coefficients = mooneyRivlin(70000 - c01, c01, K);
      const s = createSolid({
        material,
        nodes: points.map((position) => ({ position })),
        elements:
          n === 8
            ? [{ ...brick, ...coefficients, enhancedStrain: 'eas9' }]
            : [
                {
                  type: 'tetra',
                  order: n === 4 ? 1 : 2,
                  nodes: points.map((_, i) => i),
                  density: 1000,
                  ...coefficients,
                },
              ],
      });
      const volume = s.elements[0]!.volume;
      const shear = Float64Array.from(points.flatMap(([, y]) => [g * y!, 0, 0]));
      const a = solidResponse(s, shear),
        e = a.elements[0]!;
      if (e.type === 'truss') throw Error('volume');
      const r = e.mooneyRivlin!;
      expect(r.materialJacobian).toBeCloseTo(1, 13);
      expect(r.firstIsochoric).toBeCloseTo(3 + g * g, 13);
      expect(r.secondIsochoric).toBeCloseTo(3 + g * g, 13);
      expect(r.energyDensity).toBeCloseTo(70000 * g * g, 8);
      expect(a.elastic).toBeCloseTo(volume * 70000 * g * g, 8);
      const [x, y, z] = e.stress;
      expect(x![1]!).toBeCloseTo(140000 * g, 8);
      expect(x![0]! - y![1]!).toBeCloseTo(140000 * g * g, 8);
      expect(y![1]! - z![2]!).toBeCloseTo(-2 * c01 * g * g, 8);
      for (const stretch of [0.85, 1.08]) {
        const u = s.rest.map((v) => v * (stretch - 1));
        const b = solidResponse(s, u),
          q = b.elements[0]!;
        if (q.type === 'truss') throw Error('volume');
        const epsilon = stretch ** 3 - 1;
        expect(b.elastic).toBeCloseTo((volume * K * epsilon ** 2) / 2, 7);
        close(
          q.stress.flat(),
          [1, 0, 0, 0, 1, 0, 0, 0, 1].map((x) => x * K * epsilon),
          1e-7
        );
      }
    }
}, 30000);

it('matches Chrono 10 Mooney-Rivlin EAS forces including its separate skew diagnostic, and differentiates scaled native measurements', () => {
  expect(fields).toHaveLength(192);
  expect(scaled).toHaveLength(128);
  const dir = direction(24);
  for (const shape of [1, 2, 5]) {
    const o = reference(shape),
      d = createSolid(o),
      s = createSparseSolid(o);
    expect(d.elements[0]!.mooneyRivlin!.bulkModulus).toBeCloseTo(7000000, 6);
    let imbalance = 0,
      defect = 0;
    for (let p = 0; p < 8; p++) {
      const u = displacement(shape, p);
      const a = solidResponse(d, u),
        b = sparseSolidResponse(s, u);
      close(a.internal, b.internal);
      const observed = chronoHexaEASForces(d, 0, [1.4, 0.48, 0.31], u);
      close(observed.internal, a.internal);
      close(observed.native, vector(find(shape, p), 10), 1.1e-5);
      imbalance = Math.max(imbalance, peak(observed.resultant));
      const k = b.tangent.matvec(dir);
      close(
        k,
        a.tangent.map((row) => dot(row, dir)),
        1e-7
      );
      if (shape <= 2) {
        const stronger = find(shape, p, scaled);
        close(a.internal, vector(find(shape, p), 10), 4e-9);
        close(a.internal, vector(stronger, 4), 4e-9);
        close(k, vector(stronger, 7), 0.008);
        const reported = vector(find(shape, p), 13);
        defect = Math.max(defect, peak(k.map((v, i) => v - reported[i]!)));
      }
      if (p < 2) expect(Math.abs(a.elastic)).toBeLessThan(1e-20);
      if (p === 4)
        expect(a.elastic).toBeCloseTo(solidResponse(d, displacement(shape, 3)).elastic, 8);
    }
    if (shape === 5) expect(imbalance).toBeGreaterThan(27000);
    else {
      expect(imbalance).toBeLessThan(1e-8);
      expect(defect).toBeGreaterThan(shape === 2 ? 90000 : 1);
    }
  }
}, 30000);

it('differentiates the enhanced material metric and condensed tangent through nonuniform deformation', () => {
  const cases: [SolidOptions, Float64Array][] = [
    [reference(5), displacement(5, 4)],
    [reference(5, 'eas9'), displacement(5, 4)],
    [
      {
        material,
        nodes: cube.map((position) => ({ position })),
        elements: [{ ...brick, curvature: true }],
      },
      Float64Array.from(direction(33).map((v) => 0.012 * v)),
    ],
    [
      {
        material,
        nodes: tetra.map((position) => ({ position })),
        elements: [
          {
            type: 'tetra',
            order: 2,
            nodes: tetra.map((_, i) => i),
            density: 1000,
            ...mooneyRivlin(1e4, 4e4, 1e6),
          },
        ],
      },
      Float64Array.from(direction(30).map((v) => 0.007 * v)),
    ],
  ];
  for (const [o, u] of cases) {
    const d = createSolid(o);
    const a = solidResponse(d, u),
      v = direction(u.length),
      h = 1e-6;
    const trial = (step: number) =>
      solidResponse(
        d,
        u.map((x, i) => x + step * v[i]!)
      );
    const p = trial(h),
      m = trial(-h);
    close(
      a.tangent.map((row) => dot(row, v)),
      p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h)),
      0.005
    );
    expect(Math.abs(dot(v, a.internal) - (p.elastic - m.elastic) / (2 * h))).toBeLessThan(0.001);
    for (const [i, row] of a.tangent.entries())
      close(
        row,
        a.tangent.map((r) => r[i]!),
        1e-7
      );
    if (u.length === 24) {
      const point = solidStressAt(d, 0, [0.48, -0.65, 0.2], u);
      expect(peak(point.enhancement!.parameters)).toBeGreaterThan(0.0001);
      expect(Math.abs(point.jacobian - point.mooneyRivlin!.materialJacobian)).toBeGreaterThan(1e-5);
      const materialStress = point.mooneyRivlin!.secondPiola;
      for (let i = 0; i < 3; i++)
        close(
          point.piola[i]!,
          materialStress.map((row) => dot(point.deformation[i]!, row))
        );
    }
  }
}, 30000);

it('replays a native load reversal with implicit Euler, dense JSON and sparse YAML, and rolls back failed updates', () => {
  const options = reference(2);
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'solid', options }, 'json'),
    'json'
  );
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-solid', options }, 'yaml'),
    'yaml'
  );
  if (d.type !== 'solid' || s.type !== 'sparse-solid') throw Error('scenario');
  const rows = read('motion');
  expect(rows).toHaveLength(32);
  expect(sparseSolidModes(s, 1).modes[0]!.frequency).toBeCloseTo(solidModes(d)[0]!.frequency, 7);
  for (const row of rows) {
    const i = row[2]!,
      sign = i <= 9 ? 1 : i <= 14 ? 0 : i <= 23 ? -1 : 0;
    for (const node of [1, 2, 5, 6])
      d.load.set(
        [node < 4 ? 240 : 150, node % 2 ? -110 : 10, 270 - 35 * node].map((x) => sign * 0.075 * x),
        3 * node
      );
    s.load.set(d.load);
    const tol = { absoluteTolerance: 1e-8, relativeTolerance: 1e-10 };
    stepSolid(d, 0.006, tol);
    stepSparseSolid(s, 0.006, tol);
    close(s.displacement, d.displacement, 1e-11);
    close(s.velocity, d.velocity, 1e-9);
    close(s.reaction, d.reaction, 1e-7);
    close(s.displacement.slice(18, 21), row.slice(7, 10), 5e-12);
    close(s.velocity.slice(18, 21), row.slice(10), 2e-10);
  }
  const prev = [s.displacement.slice(), s.velocity.slice(), s.reaction.slice(), s.time];
  s.load[18] = 1e4;
  expect(() => stepSparseSolid(s, 0.01, { maxIterations: 1 })).toThrow();
  expect(() => stepAdaptive(s, 0.01, { initialStep: 0.001, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect([s.displacement, s.velocity, s.reaction, s.time]).toEqual(prev);
}, 30000);

it('solves finite extension with free lateral contraction from the analytical Cauchy stress', () => {
  const stretch = 1.4;
  const nodes = cube.map((position) => ({ position, fixed: position.map((x) => !x) }));
  for (const bulk of [700000, 7000000]) {
    // Isochoric principal stretches give the axial–transverse stress
    // difference. Set lateral stress to zero and bisect on lateral stretch.
    const difference = (y: number) => {
      const J = stretch * y * y,
        X = stretch ** 2 * J ** (-2 / 3),
        Y = y * y * J ** (-2 / 3);
      return (2 / J) * (56000 * (X - Y) + 14000 * (1 / Y - 1 / X));
    };
    let lo = 0.5,
      hi = 1;
    for (let i = 0; i < 60; i++) {
      const y = 0.5 * (lo + hi);
      if (bulk * (stretch * y * y - 1) > difference(y) / 3) hi = y;
      else lo = y;
    }
    const P = hi * hi * difference(hi);
    const o: SolidOptions = {
      material,
      nodes,
      elements: [{ ...brick, ...mooneyRivlin(56000, 14000, bulk), enhancedStrain: 'eas9' }],
    };
    const d = createSolid(o),
      s = createSparseSolid(o);
    d.load.set(hexaFaceForces(d, 0, 1, [P, 0, 0]));
    s.load.set(d.load);
    const tol = { steps: 4, absoluteTolerance: 1e-7, relativeTolerance: 1e-11 };
    solveSolid(d, tol);
    solveSparseSolid(s, tol);
    close(s.displacement, d.displacement);
    close(
      d.displacement,
      cube.flatMap(([x, y, z]) => [x! * (stretch - 1), y! * (hi - 1), z! * (hi - 1)]),
      1e-10
    );
    const state = solidStressAt(s, 0, [0.5, 0.1, -0.45]);
    close(state.stress.flat(), [difference(hi), 0, 0, 0, 0, 0, 0, 0, 0], 1e-5);
    expect(
      stepAdaptive(s, 0.0001, { newton: { absoluteTolerance: 1e-6 } }).accepted
    ).toBeGreaterThan(0);
    close(s.displacement, d.displacement);
  }
}, 30000);

it('checks inputs, rejects singular local shear modes and never commits a failed enhanced solve', () => {
  for (const [a, b, k] of [
    [0, 0, 1],
    [-1, 2, 1],
    [1, -1, 2],
    [1, 1, 0],
    [1, 1, Infinity],
    [NaN, 1, 3],
  ])
    expect(() => mooneyRivlin(a!, b!, k)).toThrow();
  const nodes = cube.map((position) => ({ position }));
  const ordinary = {
    type: 'hexa' as const,
    nodes: brick.nodes,
    young: 1000,
    poisson: 0.2,
    density: 1000,
  };
  expect(() => createSolid({ material, nodes, elements: [ordinary] })).toThrow(
    /secondInvariantFraction/
  );
  expect(() => createSolid({ nodes, elements: [brick] })).toThrow(/secondInvariantFraction/);
  for (const f of [1.1, -1, NaN])
    expect(() =>
      createSparseSolid({ material, nodes, elements: [{ ...brick, secondInvariantFraction: f }] })
    ).toThrow(/secondInvariantFraction/);
  const s = createSolid({ material, nodes, elements: [{ ...brick, enhancedStrain: 'eas9' }] });
  // Uniform dilation causes a loss of rank when K J(J−1)=μ.
  const critical = Math.cbrt((1 + Math.sqrt(1 + 0.08)) / 2);
  const u = s.rest.map((v) => v * (critical - 1));
  expect(() => solidResponse(s, u)).toThrow(/Singular/);
  const trial = Float64Array.from(
    cube.flatMap(([x, y, z]) => [0.05 * x! + 0.275 * z! * y!, 0.05 * y! + 1.1 * x! * z!, 0.05 * z!])
  );
  s.displacement.set(trial);
  expect(() => stepSolid(s, 0.001)).toThrow(/Mooney-Rivlin/);
  expect(s.displacement).toEqual(trial);
  expect(s.time).toBe(0);
});
