import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
  quaternionConjugate as conj,
  quaternionLog,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamSplineFrame,
  spatialBeamInertia,
  spatialBeamMass,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSparseSpatialBeam,
  loadContinuum,
  serializeContinuum,
  stepAdaptive,
  AdaptiveStepError,
  type SpatialBeam,
  type SparseSpatialBeam,
  type BeamSpline,
} from '../src/index';
import { beamInertiaLaw } from '../src/continuum/spline-inertia';

const read = (kind: string) =>
  readFileSync(new URL('./fixtures/chrono-spline-' + kind + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const g = [0.8, -2.1, 3.7];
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
  massInertia: [0.0018, 0.0036],
  massProduct: 0.0004,
};
function model(
  degree: BeamSpline['degree'] = 2,
  interior: number[] = [],
  sign = 1,
  massRule: BeamSpline['massRule'] = 'consistent',
  native = false
) {
  const U = [
    ...Array<number>(degree + 1).fill(0),
    ...interior,
    ...Array<number>(degree + 1).fill(1),
  ];
  const nodes = Array.from({ length: degree + 1 + interior.length }, (_, i) => ({
    position: [U.slice(i + 1, i + 1 + degree).reduce((s, x) => s + x, 0) / degree, 0, 0],
    fixed: Array<boolean>(6).fill(i === 0),
  }));
  const spline: BeamSpline = {
    degree,
    knots: U,
    massRule,
    ...(native && { rotationRule: 'span-log', integration: 'full' }),
  };
  const cosserat = { spline, ...(native && { momentRule: 'average' as const }) };
  const e = {
    ...mat,
    nodes: nodes.map((_, i) => i),
    massCenter: [sign * 0.025, sign * -0.037],
    cosserat,
  };
  return { nodes, elements: [e] as [typeof e] };
}
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
const close = (a: ArrayLike<number>, b: ArrayLike<number>, limit = 1e-11) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(limit);
};

it('checks native ChElementBeamIGA inertia and gravity under rigid and nonuniform rotations', () => {
  const net = read('frames'),
    mass = read('mass');
  expect(net.length).toBe(21);
  expect(mass.length).toBe(3996);
  for (const c of [4, 6]) {
    const o = model(c === 4 ? 2 : 3, [0.27, 0.71], 1, c === 4 ? 'consistent' : 'equal', true);
    const d = createSpatialBeam(o),
      s = createSparseSpatialBeam(o);
    for (const j of c === 4 ? [0, 1, 2] : [2]) {
      const rows = net.filter((r) => r[0] === c && r[1] === j);
      for (const r of rows) {
        const i = r[2]!;
        d.displacement.set(
          r.slice(3, 6).map((x, k) => x - o.nodes[i]!.position[k]!),
          3 * i
        );
        d.rotation.set(r.slice(6, 10), 4 * i);
      }
      s.displacement.set(d.displacement);
      s.rotation.set(d.rotation);
      const D = spatialBeamMass(d, g),
        S = spatialBeamMass(s, g);
      const n = d.mass.length;
      const raw = mass.filter((r) => r[0] === c && r[1] === j);
      const expected = raw.map((r) => r[4]!);
      const gravity = rows.flatMap((r) => r.slice(10));
      for (let i = 0; i < n; i++) {
        const v = Array<number>(n).fill(0);
        v[i] = 1;
        close(S.matrix.matvec(v), D.matrix[i]!);
        close(
          D.matrix.map((r) => r[i]!),
          D.matrix[i]!
        );
      }
      close(S.gravity, D.gravity);
      if (j === 2 && c === 4) {
        // The measured native mixed blocks cease to be transposes on a bent net.
        const asymmetry = Math.max(
          ...raw.map((r) => Math.abs(r[4]! - expected[n * r[3]! + r[2]!]!))
        );
        expect(asymmetry).toBeCloseTo(0.0007571996676717834, 14);
        const peak = Math.max(...D.matrix.flat().map((x, i) => Math.abs(x - expected[i]!)));
        expect(peak).toBeCloseTo(0.0003960878899671663, 13);
        close(D.gravity, gravity, 0.0015);
      } else {
        close(D.matrix.flat(), expected);
        close(D.gravity, gravity);
      }
    }
  }
}, 30000);

it('integrates the exact quadratic Bernstein mass, gravity wrench and kinetic energy despite reduced stiffness quadrature', () => {
  const m = createSpatialBeam(model());
  const { matrix: A, gravity: F } = spatialBeamMass(m, g);
  const B = [
    [1 / 5, 1 / 10, 1 / 30],
    [1 / 10, 2 / 15, 1 / 10],
    [1 / 30, 1 / 10, 1 / 5],
  ];
  expect(m.elements[0]!.spline!.stations.length).toBe(2);
  expect(m.elements[0]!.spline!.consistent!.stations.length).toBe(3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      expect(A[i * 6]![j * 6]).toBeCloseTo(B[i]![j]!, 14);
      expect(A[i * 6]![j * 6 + 5]).toBeCloseTo(-0.025 * B[i]![j]!, 14);
      expect(A[i * 6 + 4]![j * 6 + 5]).toBeCloseTo((0.025 * 0.037 - 0.0004) * B[i]![j]!, 14);
    }
    const [x, y, z] = g as [number, number, number];
    close(
      F.slice(i * 6, i * 6 + 6),
      [x, y, z, 0.025 * z + 0.037 * y, -0.037 * x, -0.025 * x].map((v) => v / 3)
    );
    // Constant angular velocity plus rigid translation at the reference origin.
    const t = i / 2;
    m.velocity.set([0.2, 0.6 + 0.8 * t, -0.1 - 0.4 * t, 0.3, 0.4, 0.8], i * 6);
  }
  const v = [
    0.2 - 0.4 * 0.037 - 0.8 * 0.025,
    0.6 + 0.8 * 0.5 + 0.3 * 0.037,
    -0.1 + 0.3 * 0.025 - 0.4 * 0.5,
  ];
  const expected =
    0.5 *
    (v.reduce((s, x) => s + x * x, 0) +
      0.0054 * 0.3 ** 2 +
      (0.0018 + 1 / 12) * 0.4 ** 2 +
      (0.0036 + 1 / 12) * 0.8 ** 2 -
      2 * 0.0004 * 0.4 * 0.8);
  const r = spatialBeamMass(m);
  expect(r.kinetic).toBeCloseTo(expected, 12);
  expect(spatialBeamResponse(m).kinetic).toBeCloseTo(expected, 12);
  close(
    r.momentum,
    A.map((row) => row.reduce((s, x, k) => s + x * m.velocity[k]!, 0))
  );
  expect(() => spatialBeamInertia(m, 0)).toThrow(/spatialBeamMass/);
}, 30000);

it('linearizes moving eccentric station inertia and its physical moment projection at finite rotations', () => {
  for (const rule of ['cumulative', 'span-log'] as const) {
    const o = model(2, [0.36], -1);
    const e = o.elements[0];
    e.cosserat.spline = { ...e.cosserat.spline, rotationRule: rule };
    const m = createSpatialBeam({ ...o, damping: 0.32 });
    const n = m.mass.length,
      q = m.rotation.slice();
    for (let j = 0; j < 4; j++) {
      m.rotation.set(axis([0, 0.6, 0.8], 0.15 * j), 4 * j);
      q.set(
        mul(
          axis(j % 2 ? [1, 0, 0] : [0, 1, 0], 0.2 * (j - 1)),
          Array.from(m.rotation.slice(4 * j, 4 * j + 4))
        ),
        4 * j
      );
    }
    for (let i = 0; i < n; i++) m.velocity[i] = 0.4 * Math.sin(0.8 * i);
    const gen = beamInertiaLaw(m, new Map());
    for (const dt of [0, 0.043]) {
      const apply = gen(m.rotation, m.velocity, dt, g);
      function trial(step: number, v: number[]) {
        const r = q.slice(),
          delta = new Float64Array(n);
        for (let j = 0; j < 4; j++) {
          const w = v.slice(6 * j + 3, 6 * j + 6),
            L = Math.hypot(...w);
          const control = mul(
            axis(
              w.map((x) => x / L),
              step * L
            ),
            Array.from(q.slice(4 * j, 4 * j + 4))
          );
          r.set(control, 4 * j);
          const inc = quaternionLog(
            mul(control, conj(Array.from(m.rotation.slice(4 * j, 4 * j + 4))))
          )
            .slice(1)
            .map((x) => 2 * x);
          delta.set(inc, 6 * j + 3);
          for (let k = 0; k < 3; k++)
            delta[6 * j + k] = 0.05 * Math.sin(6 * j + k) + step * v[6 * j + k]!;
        }
        const residual = new Float64Array(n),
          action = new Float64Array(n);
        if (!dt) delta.fill(0);
        apply(r, delta, residual, (i, k, x) => {
          action[i]! += x * v[k]!;
        });
        return { residual, action };
      }
      for (let j = 1; j < 4; j++) {
        const v = Array.from({ length: n }, (_, i) => Math.sin((i + 0.5) * j * 0.68));
        const h = 2e-6;
        const plus = trial(h, v),
          minus = trial(-h, v);
        close(
          trial(0, v).action,
          plus.residual.map((x, i) => (x - minus.residual[i]!) / (2 * h)),
          dt ? 2e-7 : 2e-9
        );
      }
    }
  }
}, 30000);

it('replays centered and offset native trajectories with a mixed-sign centroid and checkpoint restart', () => {
  const data = read('inertia');
  expect(data.length).toBe(96);
  for (const sign of [0, 1, -1]) {
    const o = model(
      sign === 1 ? 3 : 2,
      sign === 0 ? [0.39] : [],
      sign,
      sign === -1 ? 'equal' : 'consistent',
      true
    );
    let m: SpatialBeam | SparseSpatialBeam = createSpatialBeam(o);
    const k = m.mass.length - 6;
    for (const r of data.filter((r) => r[2] === sign)) {
      m.load[k] = 0.8 * r[5]!;
      m.load[k + 3] = 0.002 * r[5]!;
      if (m.type === 'spatial-beam') stepSpatialBeam(m, 0.002, exact);
      else stepSparseSpatialBeam(m, 0.002, exact);
      close(m.displacement.slice(-3), r.slice(6, 9), sign ? 1.5e-5 : 1e-11);
      close(m.rotation.slice(-4), r.slice(9, 13), sign ? 2.4e-5 : 1e-11);
      close(m.velocity.slice(-6, -3), r.slice(13, 16), sign ? 6e-4 : 1e-10);
      close(m.velocity.slice(-3), r.slice(16), sign ? 0.0024 : 1e-10);
      if (r[4] === 14) {
        const checkpoint = spatialBeamCheckpoint(m);
        const restored = loadContinuum(
          serializeContinuum(
            { version: 1, type: 'sparse-spatial-beam', options: { ...o, checkpoint } },
            'yaml'
          ),
          'yaml'
        );
        if (restored.type !== 'sparse-spatial-beam') throw Error(restored.type);
        expect(spatialBeamCheckpoint(restored)).toEqual(checkpoint);
        m = restored;
      }
    }
    const a = spatialBeamMass(m, g);
    if (m.type === 'sparse-spatial-beam')
      expect(a.kinetic).toBeCloseTo(sparseSpatialBeamResponse(m).kinetic, 12);
  }
}, 30000);

it('converges at second order to the analytical consistent-mass axial mode under SDIRK2', () => {
  // Free 2x2 blocks on the unclamped Bernstein modes are
  // M=[[2/15,1/10],[1/10,1/5]] and K=800/3 * [[4,-2],[-2,4]].
  const omega = 44.595620404877806,
    t = 0.02;
  const mode = [0.9135528725660045, 1];
  const errors: number[] = [];
  for (const h of [0.01, 0.005, 0.0025]) {
    const o = model(2, [], 0);
    for (const v of o.nodes.slice(1)) v.fixed = [false, true, true, true, true, true];
    const m = createSparseSpatialBeam(o);
    m.velocity[6] = mode[0]!;
    m.velocity[12] = 1;
    const report = stepAdaptive(m, t, {
      method: 'sdirk2',
      maxStep: h,
      initialStep: h,
      newton: exact,
      relativeTolerance: 0.2,
      displacementTolerance: 1,
      velocityTolerance: 1,
    });
    expect(report.rejected).toBe(0);
    const err = Math.hypot(
      m.velocity[12]! - Math.cos(omega * t),
      omega * m.displacement[6]! - Math.sin(omega * t)
    );
    errors.push(err);
    expect(m.displacement[3]).toBeCloseTo(mode[0]! * m.displacement[6]!, 10);
  }
  expect(errors[0]! / errors[1]!).toBeGreaterThan(3.85);
  expect(errors[1]! / errors[2]!).toBeGreaterThan(3.85);
  expect(errors[2]).toBeLessThan(0.00012);
}, 30000);

it('balances rigid translation with gravity and lumped, distributed and point inertia in one model', () => {
  const {
    nodes,
    elements: [e],
  } = model();
  const setup = {
    gravity: g,
    nodes: [
      ...nodes.map((n) => ({ position: n.position })),
      { position: [1.5, 0, 0], mass: 0.72, inertia: 0.003 },
    ],
    elements: [e, { ...mat, nodes: [2, 3], massCenter: [-0.011, 0.018], massAngle: 0.2 }],
  };
  const m = createSparseSpatialBeam(setup);
  const a = spatialBeamMass(m, g);
  expect(m.lumpedRemainder?.length).toBe(2);
  const dt = 0.003;
  stepAdaptive(m, dt, {
    initialStep: dt,
    maxStep: dt,
    method: 'sdirk2',
    newton: exact,
    relativeTolerance: 1e-4,
  });
  for (let i = 0; i < 4; i++) {
    close(m.velocity.slice(6 * i, 6 * i + 6), [...g.map((x) => dt * x), 0, 0, 0], 1e-10);
    close(
      m.displacement.slice(3 * i, 3 * i + 3),
      g.map((x) => 0.5 * dt * dt * x),
      1e-12
    );
  }
  const after = spatialBeamMass(m, g);
  close(
    after.momentum,
    a.gravity.map((x) => dt * x)
  );
  expect(after.kinetic).toBeCloseTo(0.5 * 2.22 * dt ** 2 * g.reduce((s, x) => s + x * x, 0), 12);
  const hold = createSparseSpatialBeam({
    ...setup,
    nodes: setup.nodes.map((n) => ({ ...n, fixed: Array<boolean>(6).fill(true) })),
  });
  solveSparseSpatialBeam(hold);
  close(
    hold.reaction,
    a.gravity.map((x) => -x)
  );
}, 30000);

it('retains motion, load and plastic histories when a distributed solve fails or a checkpoint uses a different inertia', () => {
  const {
    nodes,
    elements: [e],
  } = model();
  const plasticity = {
    yield: [1, 0.05, 0.05, 0.001, 0.002, 0.002],
    hardening: [80, 4, 2.4, 0.12, 0.1, 0.2],
  };
  const setup = { ...e, cosserat: { ...e.cosserat, plasticity } };
  const m = createSparseSpatialBeam({ nodes, elements: [setup], gravity: g });
  m.load[12] = 2;
  solveSparseSpatialBeam(m, { steps: 3 });
  expect(m.plasticHistory.some(Boolean)).toBe(true);
  m.load[12] = -6;
  const before = spatialBeamCheckpoint(m);
  expect(() => stepSparseSpatialBeam(m, 0.04, { maxIterations: 1, ...exact })).toThrow();
  expect(spatialBeamCheckpoint(m)).toEqual(before);
  expect(() => stepAdaptive(m, 0.002, { initialStep: 0.001, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(spatialBeamCheckpoint(m)).toEqual(before);
  const json = serializeContinuum(
    {
      version: 1,
      type: 'spatial-beam',
      options: { nodes, elements: [setup], gravity: g, checkpoint: before },
    },
    'json'
  );
  const d = loadContinuum(json, 'json');
  if (d.type !== 'spatial-beam') throw Error(d.type);
  stepSpatialBeam(d, 0.001);
  stepSparseSpatialBeam(m, 0.001);
  close(m.velocity, d.velocity, 1e-9);
  close(m.plasticHistory, d.plasticHistory);
  const copy = createSparseSpatialBeam({ nodes, elements: [{ ...setup, massProduct: 0.0008 }] });
  expect(() => restoreSpatialBeam(copy, before)).toThrow(/Incompatible/);
}, 30000);

it('recovers station kinetic energy and gravity work from measured velocities of a curved, rotating spline', () => {
  const {
    nodes,
    elements: [e],
  } = model(3, [0.48]);
  const referenceRotations = nodes.map((node, i) => {
    const x = node.position[0]!;
    node.position[2] = 0.5 * x * (1 - x);
    return axis([0, 1, 0], 0.25 * (i - 2));
  });
  const angle = 0.47;
  const m = createSpatialBeam({
    nodes,
    elements: [
      {
        ...e,
        massAngle: angle,
        cosserat: { spline: { ...e.cosserat.spline, referenceRotations } },
      },
    ],
  });
  const relative = nodes.map((_, i) => axis(i % 2 ? [0.6, 0.8, 0] : [0, 0, 1], 0.27 * i));
  function pose(t: number) {
    for (const [i, q] of relative.entries()) {
      const w = Array.from(m.velocity.slice(6 * i + 3, 6 * i + 6));
      const a = Math.hypot(...w);
      m.rotation.set(
        mul(
          axis(
            w.map((x) => x / a),
            t * a
          ),
          q
        ),
        4 * i
      );
      for (let k = 0; k < 3; k++)
        m.displacement[i * 3 + k] = 0.04 * Math.sin(i + k) + t * m.velocity[6 * i + k]!;
    }
  }
  for (let k = 0; k < m.velocity.length; k++) m.velocity[k] = 0.8 * Math.sin((k + 0.7) * 0.43);
  const h = 2e-6;
  let kinetic = 0,
    work = 0;
  for (const [j, span] of m.elements.entries()) {
    for (const point of span.spline!.consistent!.stations) {
      const sample = (t: number) => {
        pose(t);
        const { axes, position } = spatialBeamSplineFrame(m, j, point.t);
        const centroid = position.map((x, i) => x + 0.025 * axes[1]![i]! - 0.037 * axes[2]![i]!);
        return { axes, centroid };
      };
      const { axes } = sample(0),
        p = sample(h),
        n = sample(-h);
      const v = p.centroid.map((x, i) => (x - n.centroid[i]!) / (2 * h));
      const omega = [0, 1, 2].map((k) => {
        const i = (k + 1) % 3,
          l = (k + 2) % 3;
        return axes[l]!.reduce(
          (s, x, b) => s + (x * (p.axes[i]![b]! - n.axes[i]![b]!)) / (2 * h),
          0
        );
      });
      const a = omega[0]!,
        b = omega[1]! * Math.cos(angle) + omega[2]! * Math.sin(angle),
        c = -omega[1]! * Math.sin(angle) + omega[2]! * Math.cos(angle);
      kinetic +=
        0.5 *
        point.weight *
        (v.reduce((s, x) => s + x * x, 0) +
          0.0054 * a * a +
          0.0018 * b * b +
          0.0036 * c * c -
          0.0008 * b * c);
      work += point.weight * v.reduce((s, x, i) => s + x * g[i]!, 0);
    }
  }
  pose(0);
  const r = spatialBeamMass(m, g);
  expect(r.kinetic).toBeCloseTo(kinetic, 9);
  expect(r.gravity.reduce((s, x, i) => s + x * m.velocity[i]!, 0)).toBeCloseTo(work, 9);
  expect(() => spatialBeamMass(m, [1, 2, NaN])).toThrow();
  expect(() => createSpatialBeam({ nodes, elements: [{ ...e, massProduct: 1 }] })).toThrow();
}, 30000);
