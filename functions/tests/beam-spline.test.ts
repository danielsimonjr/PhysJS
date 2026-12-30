import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
  quaternionConjugate as conj,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamSection,
  spatialBeamSplineFrame,
  spatialBeamSplineLoad,
  spatialBeamRotation,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type BeamSpline,
  type SpatialBeamElement,
  type SpatialBeam,
  type SparseSpatialBeam,
} from '../src/index';

const read = (kind: string) =>
  readFileSync(new URL('./fixtures/chrono-spline-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));

const mat = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
  shearRigidity: [40, 24],
};
const K = [800, 40, 24, 1.2, 1, 2];
const plasticity = (shear = true) => ({
  yield: [8, shear ? 0.8 : 1e5, 0.72, 0.048, 0.05, 0.12],
  hardening: [0.2, shear ? 0.11 : 0, 0.12, 0.14, 0.17, 0.15].map((x, i) => x * K[i]!),
  kinematicHardening: [0.05, 0.07, 0.09, 0.08, 0.04, 0.06].map((x, i) => x * K[i]!),
});
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
};
const knots = (degree: number, interior: number[]) => [
  ...Array<number>(degree + 1).fill(0),
  ...interior,
  ...Array<number>(degree + 1).fill(1),
];
const native = { rotationRule: 'span-log', massRule: 'equal' } as const;
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
const fixed = Array<boolean>(6).fill(true);
const build = (degree: BeamSpline['degree'], interior: number[] = []) => {
  const U = knots(degree, interior);
  const nodes = Array.from({ length: degree + 1 + interior.length }, (_, i) => ({
    position: [U.slice(i + 1, i + degree + 1).reduce((s, x) => s + x, 0) / degree, 0, 0],
    fixed: Array<boolean>(6).fill(i === 0),
  }));
  const spline: BeamSpline = { degree, knots: U };
  const element = { ...mat, nodes: nodes.map((_, i) => i), cosserat: { spline } };
  return { nodes, elements: [element] as [typeof element] };
};

it('matches curved ChElementBeamIGA controls, repeated knots and independent Gauss histories', () => {
  const loads = read('load');
  expect(loads.length).toBe(150);
  const net = read('net'),
    data = read('stations');
  expect(net.length).toBe(102);
  expect(data.length).toBe(150);
  let gap = 0;
  for (const c of [3, 4, 6]) {
    const degree = c === 4 ? 2 : 3;
    const initial = net.filter((r) => r[0] === c && r[1] === 0);
    const spline: BeamSpline = {
      degree,
      ...native,
      knots: knots(degree, c === 4 ? [0.52, 0.52] : [0.27, 0.71]),
      integration: c === 3 ? 'full' : 'reduced',
      referenceRotations: initial.map((r) => r.slice(6, 10)),
    };
    const m = createSparseSpatialBeam({
      nodes: initial.map((r) => ({ position: r.slice(3, 6) })),
      elements: [
        {
          ...mat,
          nodes: initial.map((r) => r[2]!),
          cosserat: { spline, momentRule: 'average', plasticity: plasticity(c === 6) },
        },
      ],
    });
    expect(m.elements.length).toBe(c === 4 ? 2 : 3);
    for (let j = 0; j < 6; j++) {
      const rows = net.filter((r) => r[0] === c && r[1] === j);
      for (const r of rows) {
        const i = r[2]!;
        m.displacement.set(
          r.slice(3, 6).map((x, k) => x - initial[i]![3 + k]!),
          3 * i
        );
        m.rotation.set(mul(r.slice(6, 10), conj(initial[i]!.slice(6, 10))), 4 * i);
        expect(m.mass[6 * i]).toBeCloseTo(r[16]!, 12);
      }
      if (j === 3)
        for (const r of loads.filter((x) => x[0] === c)) {
          const span = r[2]!,
            t = r[3]!,
            i = r[4]!;
          const field = spatialBeamSplineFrame(m, span, t);
          close([...field.position, field.jacobian], r.slice(5, 9));
          const actions = spatialBeamSplineLoad(m, span, t, [1.2, -2.3, 3.4, -0.4, 0.5, 0.6]);
          close(actions.slice(i * 6, i * 6 + 6), r.slice(9));
        }
      const saved = m.plasticHistory.slice();
      const a = sparseSpatialBeamResponse(m);
      expect(m.plasticHistory).toEqual(saved);
      if (c !== 6)
        close(
          a.internal,
          rows.flatMap((r) => r.slice(10, 16))
        );
      for (const r of data.filter((r) => r[0] === c && r[1] === j)) {
        // Native Gauss roots run from right to left.
        const point = a.elements[r[2]!]!.stations!.at(-1 - r[3]!)!;
        const p = point.cosserat;
        close(p.strain, r.slice(4, 10));
        if (c === 6) {
          gap = Math.max(gap, Math.abs(p.stress[1]! - r[11]!));
          expect(r[11]).toBeCloseTo(40 * r[5]!, 10);
        } else {
          close(p.stress, r.slice(10, 16));
          close([...p.plasticStrain, ...p.accumulated], r.slice(16));
        }
        if (j === 3) {
          const field = spatialBeamSection(m, r[2]!, point.t);
          close(field.position, point.position);
          close(field.cosserat!.stress, p.stress);
        }
      }
      m.plasticHistory.set(a.plasticHistory);
    }
    expect(() => spatialBeamSection(m, 0, 0)).toThrow(/Gauss/);
  }
  expect(gap).toBeGreaterThan(3);
}, 30000);

it('replays native elastic and plastic implicit trajectories through a dense to sparse YAML restart', () => {
  const rows = read('dynamic');
  expect(rows.length).toBe(80);
  for (const degree of [2, 3] as const) {
    const {
      nodes,
      elements: [e],
    } = build(degree, degree === 2 ? [0.27, 0.71] : []);
    const options = {
      nodes,
      elements: [
        {
          ...e,
          cosserat: {
            spline: { ...e.cosserat.spline, ...native },
            momentRule: 'average' as const,
            ...(degree === 3 && {
              plasticity: plasticity(false),
              historyRule: 'velocity-predictor' as const,
            }),
          },
        },
      ],
    };
    let m: SpatialBeam | SparseSpatialBeam = createSpatialBeam(options);
    const i = nodes.length - 1;
    for (const r of rows.filter((x) => x[0] === degree)) {
      m.load[i * 6] = 11 * r[4]!;
      m.load[i * 6 + 3] = 0.085 * r[4]!;
      if (m.type === 'spatial-beam') stepSpatialBeam(m, 0.004, exact);
      else stepSparseSpatialBeam(m, 0.004, exact);
      close(
        [m.displacement[3 * i]!, spatialBeamRotation(m, i)[0]!],
        r.slice(5, 7),
        degree === 2 ? 1e-10 : 1e-5
      );
      close(
        [m.velocity[6 * i]!, m.velocity[6 * i + 3]!],
        r.slice(7),
        degree === 2 ? 1e-10 : 2.1e-4
      );
      if (r[3] === 14) {
        const checkpoint = spatialBeamCheckpoint(m);
        const model = loadContinuum(
          serializeContinuum(
            { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint } },
            'yaml'
          ),
          'yaml'
        );
        if (model.type !== 'sparse-spatial-beam') throw Error(model.type);
        expect(spatialBeamCheckpoint(model)).toEqual(checkpoint);
        m = model;
      }
    }
    if (degree === 3) expect(m.plasticHistory.some(Boolean)).toBe(true);
  }
}, 30000);

it('preserves rigid motion, basis continuity and opposite quaternion representatives on a curved control net', () => {
  const o = build(3, [0.3, 0.67]);
  const s = o.elements[0].cosserat.spline;
  const q = o.nodes.map((v, i) => {
    const x = v.position[0]!;
    v.position[1] = 0.4 * x * (1 - x);
    return axis(i % 2 ? [1, 0, 0] : [0, 0, 1], 0.16 * i);
  });
  const options = {
    nodes: o.nodes,
    elements: [{ ...o.elements[0], cosserat: { spline: { ...s, referenceRotations: q } } }],
  };
  const m = createSpatialBeam(options);
  const rigid = axis([0.6, 0, 0.8], 2.21);
  for (const [i, v] of o.nodes.entries()) {
    m.rotation.set(
      rigid.map((x) => (i % 2 ? -x : x)),
      4 * i
    );
    m.displacement.set(
      rotate(rigid, v.position).map((x, k) => x - v.position[k]! + k * 0.7),
      3 * i
    );
  }
  const out = spatialBeamResponse(m);
  close(out.internal, new Array<number>(m.mass.length).fill(0));
  expect(out.elastic).toBeLessThan(1e-23);
  m.rotation.set(mul(axis([0, 1, 0], 0.45), rigid), 8);
  m.displacement[4]! += 0.13;
  for (let j = 0; j < 2; j++) {
    const a = spatialBeamSection(m, j, 1),
      b = spatialBeamSection(m, j + 1, 0);
    close(a.position, b.position);
    close(a.axes!.flat(), b.axes!.flat());
    close(a.curvature, b.curvature);
    close(a.strain, b.strain);
  }
  // The alternate first-control chart need not preserve continuity.
  const c = createSpatialBeam({
    nodes: o.nodes,
    elements: [
      {
        ...o.elements[0],
        cosserat: { spline: { ...s, referenceRotations: q, rotationRule: 'span-log' } },
      },
    ],
  });
  c.rotation.set(m.rotation);
  const a = spatialBeamSection(c, 0, 1),
    b = spatialBeamSection(c, 1, 0);
  expect(
    Math.max(...a.axes!.flat().map((x, i) => Math.abs(x - b.axes!.flat()[i]!)))
  ).toBeGreaterThan(1e-5);
}, 30000);

it('differentiates the SO(3) kinematics, material updates and physical control moments with both rotation rules', () => {
  for (const [rotationRule, momentRule] of [
    ['cumulative', 'variational'],
    ['span-log', 'average'],
    ['span-log', 'variational'],
  ] as const) {
    const {
      nodes,
      elements: [e],
    } = build(2);
    const options = {
      nodes,
      elements: [
        {
          ...e,
          cosserat: {
            spline: { degree: 2 as const, rotationRule },
            momentRule,
            plasticity: plasticity(),
          },
        },
      ],
    };
    const d = createSpatialBeam(options),
      s = createSparseSpatialBeam(options);
    d.displacement.set([0.02, -0.05, 0.07, 0.035, 0.08, 0.13, 0.1, 0.14, 0.035]);
    d.rotation.set(axis([1, 0, 0], 0.5), 0);
    d.rotation.set(axis([0, 1, 0], -0.42), 4);
    d.rotation.set(axis([0, 0, 1], 0.85), 8);
    s.displacement.set(d.displacement);
    s.rotation.set(d.rotation);
    const a = spatialBeamResponse(d),
      b = sparseSpatialBeamResponse(s);
    close(a.internal, b.internal);
    expect(a.dissipated).toBeGreaterThan(0.01);
    for (let i = 0; i < 3; i++) {
      const v = Array.from({ length: 18 }, (_, k) => Math.sin(0.71 * (k + 2) ** (1 + i / 4)));
      function trial(h: number) {
        const u = d.displacement.slice(),
          r = d.rotation.slice();
        for (let j = 0; j < 3; j++) {
          const w = v.slice(6 * j + 3, 6 * j + 6),
            norm = Math.hypot(...w);
          r.set(
            mul(
              axis(
                w.map((x) => x / norm),
                h * norm
              ),
              Array.from(r.slice(4 * j, 4 * j + 4))
            ),
            4 * j
          );
          for (let k = 0; k < 3; k++) u[3 * j + k]! += h * v[6 * j + k]!;
        }
        return spatialBeamResponse(d, u, r);
      }
      const h = 2e-6,
        high = trial(h),
        low = trial(-h);
      const slope = high.internal.map((x, k) => (x - low.internal[k]!) / (2 * h));
      const product = (row: ArrayLike<number>) =>
        Array.from(row, (x, k) => x * v[k]!).reduce((s, x) => s + x, 0);
      close(a.tangent.map(product), slope, 3e-6);
      close(b.tangent.matvec(v), slope, 3e-6);
      if (momentRule === 'variational') {
        const energy = (r: typeof a) => r.elastic + r.hardening + r.dissipated;
        expect((energy(high) - energy(low)) / (2 * h)).toBeCloseTo(product(a.internal), 6);
      }
    }
  }
}, 30000);

it('converges to a circular arc under an end couple with degree and span refinement', () => {
  const theta = 0.65,
    M = 2 * theta;
  const target = [Math.sin(theta) / theta - 1, (1 - Math.cos(theta)) / theta, 0];
  for (const [p, n, limit] of [
    [2, 1, 4.2e-5],
    [2, 2, 1.7e-5],
    [2, 4, 2.7e-7],
    [3, 1, 3.8e-8],
    [4, 1, 4e-11],
  ] as const) {
    const { nodes, elements } = build(
      p,
      Array.from({ length: n - 1 }, (_, i) => (i + 1) / n)
    );
    const m = createSparseSpatialBeam({ nodes, elements });
    const j = m.load.length - 1;
    m.load[j] = M;
    solveSparseSpatialBeam(m, { steps: 3, absoluteTolerance: 1e-10, relativeTolerance: 1e-10 });
    const tip = spatialBeamSection(m, n - 1, 1);
    const err = Math.hypot(...tip.position.map((x, k) => x - (k === 0 ? 1 : 0) - target[k]!));
    expect(err).toBeLessThan(limit);
    expect(m.reaction[5]).toBeCloseTo(-M, 8);
    expect(Math.hypot(...m.reaction.slice(0, 5))).toBeLessThan(1e-8);
    expect(m.elements).toHaveLength(n);
    for (const span of m.elements) close(span.chord, [1 / n, 0, 0]);
    expect(m.mass.filter((_, i) => i % 6 === 0).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    if (n === 1) {
      expect(sparseSpatialBeamResponse(m).elastic).toBeCloseTo(0.5 * M * theta, 8);
      expect(spatialBeamRotation(m, p)[2]).toBeCloseTo(theta, 8);
    }
  }
}, 60000);

it('commits and rolls back every station in a mixed linear and cubic beam with prescribed loading', () => {
  const {
    nodes,
    elements: [e],
  } = build(3, [0.4]);
  const driven = nodes.map((n) => ({ ...n, fixed }));
  const material = plasticity();
  const o = {
    nodes: [...driven, { position: [2, 0, 0], fixed: [false, true, true, true, true, true] }],
    elements: [
      { ...e, cosserat: { ...e.cosserat, plasticity: material } },
      { ...mat, nodes: [0, 5], cosserat: { plasticity: material } },
    ],
  };
  const d = createSpatialBeam(o),
    s = createSparseSpatialBeam(o);
  for (const m of [d, s]) {
    for (const [i, n] of nodes.entries()) m.prescribed[6 * i] = 0.06 * n.position[0]! ** 2;
    m.load[30] = 12;
    const before = spatialBeamCheckpoint(m);
    expect(m.plasticHistory.length).toBe(12 * 7);
    expect(() =>
      m.type === 'spatial-beam'
        ? solveSpatialBeam(m, { steps: 2, maxIterations: 1 })
        : solveSparseSpatialBeam(m, { steps: 2, maxIterations: 1 })
    ).toThrow();
    expect(spatialBeamCheckpoint(m)).toEqual(before);
  }
  solveSpatialBeam(d, { steps: 2, ...exact });
  solveSparseSpatialBeam(s, { steps: 2, ...exact });
  close(s.plasticHistory, d.plasticHistory);
  const response = spatialBeamResponse(d);
  const states = response.elements.slice(0, 2).flatMap((v) => v.stations!);
  const totals =
    states.reduce((x, p) => x + p.weight * p.cosserat.dissipation, 0) +
    2 * response.elements[2]!.cosserat!.dissipation;
  expect(response.dissipation).toBeCloseTo(totals, 12);
  expect(response.dissipated).toBeLessThan(1e-10);
  expect(new Set(states.map((p) => p.cosserat.plasticStrain[0]!)).size).toBeGreaterThan(4);
  const checkpoint = spatialBeamCheckpoint(d);
  const json = serializeContinuum(
    { version: 1, type: 'sparse-spatial-beam', options: { ...o, checkpoint } },
    'json'
  );
  const recovered = loadContinuum(json, 'json');
  if (recovered.type !== 'sparse-spatial-beam') throw Error(recovered.type);
  expect(spatialBeamCheckpoint(recovered)).toEqual(checkpoint);
  for (const m of [d, recovered]) {
    m.prescribed[24] = -0.04;
    const before = spatialBeamCheckpoint(m);
    expect(() => stepAdaptive(m, 0.002, { maxAttempts: 1, maxStep: 0.001 })).toThrow(
      AdaptiveStepError
    );
    expect(spatialBeamCheckpoint(m)).toEqual(before);
    m.prescribed[24] = 0.06;
    stepAdaptive(m, 0.0002, { maxStep: 0.0001 });
    expect(m.time).toBeCloseTo(0.0002, 12);
  }
  close(d.plasticHistory, recovered.plasticHistory);
  const other = createSpatialBeam({
    ...o,
    elements: [
      { ...e, cosserat: { spline: { degree: 3, knots: knots(3, [0.5]) }, plasticity: material } },
      o.elements[1]!,
    ],
  });
  expect(() => restoreSpatialBeam(other, checkpoint)).toThrow(/Incompatible/);
}, 30000);

it('rejects singular or malformed control nets, collapses between Gauss stations and relative half turns', () => {
  const {
    nodes,
    elements: [e],
  } = build(2);
  const create = (element: SpatialBeamElement) => createSpatialBeam({ nodes, elements: [element] });
  for (const change of [
    { degree: 1 },
    { degree: 5 },
    { integration: 'x' },
    { massRule: 'x' },
    { rotationRule: 'x' },
    { knots: [0, 0, 0, 1, 1] },
    { knots: [0, 0, 0, 1, 2, 2] },
    { knots: [1, 1, 1, 0, 0, 0] },
    { referenceRotations: [[1, 0, 0, 0]] },
    {
      referenceRotations: [
        [1, 0, 0, 0],
        [0, 0, 0, 0],
        [1, 0, 0, 0],
      ],
    },
    {
      referenceRotations: [
        [1, 0, 0, 0],
        [0, 0, 0, 1],
        [1, 0, 0, 0],
      ],
    },
  ]) {
    const spline = { degree: 2, ...change } as BeamSpline;
    expect(() => create({ ...e, cosserat: { spline } })).toThrow();
  }
  expect(() => create({ ...e, nodes: [0, 1, 1] })).toThrow();
  expect(() => create({ ...e, nodes: [0, 3, 2] })).toThrow();
  expect(() => create({ ...e, elasticCenter: [0.02, 0] })).toThrow();
  expect(() => createSpatialBeam(build(2, [0.4, 0.4, 0.4]))).toThrow(/multiplicity/);
  expect(() => createSpatialBeam(build(3, [0.7, 0.3]))).toThrow();
  const m = create(e);
  m.displacement[3] = -1; // control X = -0.5, tangent vanishes at t = 0.25
  expect(() => spatialBeamResponse(m)).toThrow(/Collapsed spline/);
  m.displacement.fill(0);
  m.rotation.set([0, 1, 0, 0], 4);
  expect(() => spatialBeamResponse(m)).toThrow(/half-turn/);
  expect(() => spatialBeamSection(m, 0, -0.01)).toThrow();
});

it('maps an interior force and couple to work-conjugate control loads in a rotated beam', () => {
  const m = createSpatialBeam(build(3));
  m.rotation.set(axis([1, 0, 0], 0.8), 0);
  m.rotation.set(axis([0, 1, 0], -0.7), 4);
  m.rotation.set(axis([0, 0, 1], 0.5), 8);
  m.rotation.set(axis([0.6, 0, 0.8], 1.4), 12);
  const wrench = [1.2, -2.3, 3.4, -0.4, 0.5, 0.6],
    t = 0.42;
  const before = spatialBeamCheckpoint(m);
  const field = spatialBeamSplineFrame(m, 0, t);
  const actions = spatialBeamSplineLoad(m, 0, t, wrench);
  close(
    wrench.map((_, k) => actions[k]! + actions[6 + k]! + actions[12 + k]! + actions[18 + k]!),
    wrench
  );
  expect(spatialBeamCheckpoint(m)).toEqual(before);
  const v = Array.from({ length: 24 }, (_, i) => Math.cos(1.2 * i));
  const trial = (h: number) => {
    for (let i = 0; i < 4; i++) {
      const w = v.slice(6 * i + 3, 6 * i + 6),
        L = Math.hypot(...w);
      m.rotation.set(
        mul(
          axis(
            w.map((x) => x / L),
            h * L
          ),
          before.rotation.slice(4 * i, 4 * i + 4)
        ),
        i * 4
      );
      m.displacement.set(
        v.slice(6 * i, 6 * i + 3).map((x) => h * x),
        3 * i
      );
    }
    return spatialBeamSplineFrame(m, 0, t);
  };
  const h = 1e-6,
    high = trial(h),
    low = trial(-h);
  const vel = high.position.map((x, i) => (x - low.position[i]!) / (2 * h));
  // Spatial angular velocity equals half the sum of director cross rates.
  const spin = [0, 1, 2].map((k) => {
    const a = (k + 1) % 3,
      b = (k + 2) % 3;
    return field.axes.reduce(
      (q, x, i) =>
        q +
        (x[a]! * (high.axes[i]![b]! - low.axes[i]![b]!) -
          x[b]! * (high.axes[i]![a]! - low.axes[i]![a]!)) /
          (4 * h),
      0
    );
  });
  const work = actions.reduce((s, f, i) => s + f * v[i]!, 0);
  expect(work).toBeCloseTo(
    [...vel, ...spin].reduce((s, x, i) => s + x * wrench[i]!, 0),
    8
  );
  expect(() => spatialBeamSplineLoad(m, 0, 0, [1, 2, 3])).toThrow();
  expect(() => spatialBeamSplineFrame(m, 1, 0)).toThrow();
}, 30000);
