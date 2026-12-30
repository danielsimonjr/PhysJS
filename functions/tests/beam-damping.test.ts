import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamDamping,
  cosseratDampingResponse,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  solveSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type CosseratBeam,
} from '../src/index';

const mat = {
  shearRigidity: [40, 24],
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
};
const K = [800, 40, 24, 1.2, 1, 2],
  R = [0.45, -0.22, 0.33, 0.76, -0.28, 0.56];
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
function matrix(t: number) {
  const C = K.map(() => K.map(() => 0 as number)),
    a = [
      0.015, -0.08, 0.22, -0.12, 0.15, 0.08, 0.11, 0.06, -0.13, -0.1, 0.06, 0.04, -0.12, 0.08, 0.07,
    ];
  for (let i = 0; i < 6; i++) {
    C[i]![i] = K[i]! * (1 + t * R[i]!);
    for (let j = i + 1; j < 6; j++)
      C[i]![j] = C[j]![i] = (1 - 1.75 * t) * a.shift()! * Math.sqrt(K[i]! * K[j]!);
  }
  return C;
}
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-damping-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
function close(x: ArrayLike<number>, y: ArrayLike<number>, eps = 1e-11) {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (v, i) => Math.abs(v - y[i]!)))).toBeLessThan(eps);
}
const linear = [14, 1.4, 0.9, 0.021, 0.032, 0.058];
const beta = 0.012;
const damping = (type: number) => (type ? { beta } : { linear });
function setup(cosserat: CosseratBeam, positions = [0, 1]) {
  return {
    nodes: positions.map((x, i) => ({ position: [x, 0, 0], fixed: Array<boolean>(6).fill(!i) })),
    elements: [{ ...mat, nodes: positions.map((_, i) => i), cosserat }],
  };
}
function straight(p: number, type: number, mixed: boolean, spans = 1, gradient = false) {
  if (p !== 1 && p !== 2 && p !== 3) throw Error('Unknown degree');
  return setup(
    {
      damping: { ...damping(type), rateRule: gradient ? 'velocity-gradient' : 'objective' },
      momentRule: 'average',
      ...(mixed && { rigidityMatrix: matrix(0) }),
      ...(p !== 1 && { spline: { degree: p, rotationRule: 'span-log', massRule: 'equal' } }),
    },
    p === 1 ? [0, 1] : spans === 2 ? [0, 0.25, 0.75, 1] : [0, 1 / 3, 2 / 3, 1]
  );
}
it('matches Chrono 10 section coefficients and combined viscous resultants', () => {
  const data = read('sections');
  expect(data.length).toBe(32);
  for (const row of data) {
    const rate = row.slice(3, 9);
    const r = cosseratDampingResponse(row[1] ? matrix(0) : K, damping(row[0]!), rate);
    close(r.stress, row.slice(9), 1e-13);
    expect(r.power).toBeGreaterThan(0);
    if (row[2]! < 6) close(r.matrix[row[2]!]!, r.stress);
  }
  const rates = K.map((x, i) => 0.37 * Math.sin(x + i));
  const a = cosseratDampingResponse(matrix(0), { linear, beta }, rates);
  close(
    a.stress,
    cosseratDampingResponse(matrix(0), { beta }, rates).stress.map(
      (v, i) => v + linear[i]! * rates[i]!
    )
  );
});

it('keeps rigid-motion damping zero even on a bent spline and distinguishes a native energy source', () => {
  const data = read('rates');
  expect(data.length).toBe(144);
  for (let j = 0; j < data.length;) {
    const [p, type, pose, mode] = data[j]! as [number, number, number, number];
    const native: number[] = [];
    const options = straight(p, type, true);
    const s = createSpatialBeam(options);
    for (let i = 0; i <= p; i++, j++) {
      const row = data[j]!;
      s.displacement.set(
        row.slice(5, 8).map((v, k) => (k ? v : v - i / p)),
        3 * i
      );
      s.rotation.set(row.slice(8, 12), 4 * i);
      s.velocity.set(row.slice(12, 18), 6 * i);
      native.push(...row.slice(18));
    }
    const z = s.velocity.map(() => 0);
    const r = spatialBeamDamping(s);
    const work = (f: ArrayLike<number>) => s.velocity.reduce((sum, x, i) => sum + x * f[i]!, 0);
    expect(r.power).toBeGreaterThanOrEqual(0);
    expect(work(r.internal)).toBeCloseTo(r.power, 11);
    const replay = createSparseSpatialBeam(straight(p, type, true, 1, true));
    const g = spatialBeamDamping(replay, s.displacement, s.rotation, s.velocity);
    close(g.internal, native);
    expect(g.power).toBeCloseTo(work(native), 11);
    expect(g.stations.reduce((x, y) => x + y.weight * y.mechanicalPower, 0)).toBeCloseTo(
      g.power,
      12
    );
    if (!mode) {
      close(r.internal, z);
      const v = createSparseSpatialBeam({
        ...options,
        elements: options.elements.map((e) => ({
          ...e,
          cosserat: { ...e.cosserat, momentRule: 'variational' },
        })),
      });
      close(spatialBeamDamping(v, s.displacement, s.rotation, s.velocity).internal, z);
      if (!pose && p === 1 && !type) expect(native[7]).toBeCloseTo(0.518, 13);
    }
    if (pose !== 2 && (mode === 3 || mode === 4)) close(r.internal, native);
    if (!pose && p === 1 && !type && mode === 5) {
      expect(work(native)).toBeCloseTo(-0.35, 13);
      expect(g.power).toBeCloseTo(-0.35, 13);
      const st = g.stations[0]!;
      expect(st.power).toBeCloseTo(0.35, 13);
      expect(st.rate[1]).toBeCloseTo(0.5, 13);
      expect(st.conjugateRate[1]).toBeCloseTo(-0.5, 13);
      expect(r.power).toBeCloseTo(0.35, 13);
      close(
        r.internal,
        native.map((x) => -x)
      );
    }
  }
}, 30000);

for (const p of [1, 2, 3])
  it(`replays the native degree ${p} cantilever pulse, unloading and reversed loading`, () => {
    const rows = read('motion').filter((r) => r[0] === p);
    expect(rows.length).toBe(36);
    const [degree, n, kind, mixed] = rows[0]! as [number, number, number, number];
    const o = straight(degree, kind, Boolean(mixed), n, Boolean(mixed));
    const s = loadContinuum(
      serializeContinuum(
        {
          version: 1,
          type: degree === 2 ? 'spatial-beam' : 'sparse-spatial-beam',
          options: o,
        },
        'yaml'
      ),
      'yaml'
    );
    if (s.type !== 'spatial-beam' && s.type !== 'sparse-spatial-beam') throw Error(s.type);
    for (const r of rows) {
      const f = r[5]!;
      s.load.set(
        [0.85, mixed ? -0.11 : 0, mixed ? 0.069 : 0].map((x) => x * f),
        s.mass.length - 6
      );
      s.localTorque.set(
        (mixed ? [0.002, -0.001, 0.003] : [0.021, 0, 0]).map((x) => x * f),
        s.localTorque.length - 3
      );
      if (s.type === 'spatial-beam') stepSpatialBeam(s, 0.002, exact);
      else stepSparseSpatialBeam(s, 0.002, exact);
      close(s.displacement.slice(-3), r.slice(6, 9), mixed ? 1.2e-8 : 1e-11);
      // Compare the physical angle, independent of quaternion sign.
      const q = s.rotation.slice(-4),
        ref = r.slice(9, 13);
      const sign = ref.reduce((z, x, i) => z + x * q[i]!, 0) < 0 ? -1 : 1;
      const angle = 4 * Math.asin(Math.hypot(...ref.map((v, i) => v - sign * q[i]!)) / 2);
      expect(angle).toBeLessThan(mixed ? 4.5e-7 : 1e-11);
      close(s.velocity.slice(-6, -3), r.slice(13, 16), mixed ? 5e-7 : 1e-10);
      close(s.velocity.slice(-3), r.slice(16), mixed ? 1.3e-5 : 1e-10);
    }
  }, 30000);

it('differentiates velocity and configuration separately on tapered members, conserving momentum and angular momentum', () => {
  for (const rule of ['average', 'gradient', 'variational'] as const)
    for (const spline of [false, true]) {
      const momentRule = rule === 'gradient' ? 'average' : rule;
      const options = setup(
        {
          rigidityMatrix: matrix(0),
          endRigidityMatrix: matrix(1),
          damping: {
            linear,
            beta,
            rateRule: rule === 'gradient' ? 'velocity-gradient' : 'objective',
          },
          momentRule,
          ...(spline && {
            spline: {
              degree: 2,
              rotationRule: momentRule === 'average' ? 'span-log' : 'cumulative',
            },
          }),
        },
        spline ? [0, 0.2, 0.7, 1] : [0, 1]
      );
      const m = createSpatialBeam(options),
        s = createSparseSpatialBeam(options),
        n = m.mass.length;
      for (const [i] of options.nodes.entries()) {
        m.displacement.set([0.08 * i, -0.12 * Math.sin(i), 0.04 * Math.cos(i)], 3 * i);
        m.rotation.set(axis(i % 2 ? [0.6, 0.48, 0.64] : [0, 1, 0], 0.35 * i - 0.14), 4 * i);
      }
      for (let i = 0; i < n; i++) m.velocity[i] = 0.26 * Math.cos(0.72 * i);
      const r = spatialBeamDamping(m);
      const b = spatialBeamDamping(s, m.displacement, m.rotation, m.velocity);
      close(b.internal, r.internal);
      close(b.velocityTangent.matvec(Array.from(m.velocity)), r.internal);
      if (rule !== 'gradient')
        for (const [i, row] of r.velocityTangent.entries())
          close(
            row,
            r.velocityTangent.map((x) => x[i]!)
          );
      const sum = new Float64Array(6);
      const F = r.internal;
      for (let i = 0; i < n; i += 6) {
        const x = [0, 1, 2].map((k) => m.rest[i / 2 + k]! + m.displacement[i / 2 + k]!);
        for (let k = 0; k < 3; k++) {
          const a = (k + 1) % 3,
            c = (k + 2) % 3;
          sum[k]! += F[i + k]!;
          sum[k + 3]! += F[i + k + 3]! + x[a]! * F[i + c]! - x[c]! * F[i + a]!;
        }
      }
      close(sum, new Float64Array(6));
      for (const point of r.stations) {
        const t = spline ? (point.element + point.t) / 2 : 0.5;
        close(
          point.matrix.flat(),
          cosseratDampingResponse(matrix(t), { linear, beta }, point.rate).matrix.flat()
        );
      }
      for (const l of [1, 2, 3]) {
        const d = Array.from(m.mass, (_, i) => Math.sin((i + 1) * 0.79 * l));
        function perturb(h: number) {
          const u = m.displacement.slice(),
            q = m.rotation.slice();
          for (let i = 0; i < n; i += 6) {
            const w = d.slice(i + 3, i + 6),
              L = Math.hypot(...w);
            for (let k = 0; k < 3; k++) u[i / 2 + k]! += d[i + k]! * h;
            q.set(
              mul(
                axis(
                  w.map((x) => x / L),
                  L * h
                ),
                Array.from(m.rotation.slice((2 * i) / 3, (2 * i) / 3 + 4))
              ),
              (2 * i) / 3
            );
          }
          return spatialBeamDamping(m, u, q).internal;
        }
        const h = 1e-6,
          a = perturb(h),
          c = perturb(-h);
        const expected = a.map((v, i) => (v - c[i]!) / (2 * h));
        close(b.configurationTangent.matvec(d), expected, 1e-7);
        const mult = (A: number[][]) => A.map((row) => row.reduce((z, x, j) => z + x * d[j]!, 0));
        close(mult(r.configurationTangent), expected, 1e-7);
        close(
          mult(r.velocityTangent),
          spatialBeamDamping(m, undefined, undefined, Float64Array.from(d)).internal
        );
      }
    }
}, 30000);
it('adds damping to dynamic reactions and gives the backward Euler axial solution with independent mass damping', () => {
  const o = setup({ damping: { beta, linear } });
  const c = 14 + beta * 800,
    mass = 0.5,
    dt = 0.02;
  o.nodes[1]!.fixed.fill(true);
  const m = createSpatialBeam(o);
  m.prescribed[6] = 0.01;
  stepSpatialBeam(m, dt);
  expect(m.reaction[6]).toBeCloseTo(8 + c * 0.5 + (mass * 0.5) / dt, 11);
  expect(m.reaction[0]).toBeCloseTo(-8 - c * 0.5, 11);
  expect(spatialBeamDamping(m).power).toBeCloseTo(c * 0.25, 11);
  solveSpatialBeam(m);
  expect(m.reaction[6]).toBeCloseTo(8, 11);
  expect(m.reaction[0]).toBeCloseTo(-8, 11);

  o.nodes[1]!.fixed[0] = false;
  const a = 1.37;
  const b = createSparseSpatialBeam({ ...o, damping: a });
  b.velocity[6] = 1;
  for (const load of [2, 0, -3, -1.5]) {
    const rhs = mass * b.velocity[6]! + dt * (load - 800 * b.displacement[3]!);
    const v = rhs / (mass + dt * (c + mass * a) + dt * dt * 800);
    const u = b.displacement[3]! + dt * v;
    b.load[6] = load;
    stepSparseSpatialBeam(b, dt, exact);
    expect(b.displacement[3]).toBeCloseTo(u, 12);
    expect(b.velocity[6]).toBeCloseTo(v, 11);
    expect(b.reaction[0]).toBeCloseTo(-800 * u - c * v, 10);
  }
});

it('converges at second order for a freely decaying underdamped axial oscillator', () => {
  const t = 0.04,
    gamma = (linear[0]! + beta * 800) / (2 * 0.5),
    omega = Math.sqrt(800 / 0.5 - gamma ** 2);
  const u = (Math.exp(-gamma * t) * Math.sin(omega * t)) / omega;
  const v = Math.exp(-gamma * t) * Math.cos(omega * t) - gamma * u;
  const errors = [];
  for (const h of [0.01, 0.005, 0.0025]) {
    const o = setup({ damping: { linear, beta } });
    o.nodes[1]!.fixed = [false, true, true, true, true, true];
    const s = createSpatialBeam(o);
    s.velocity[6] = 1;
    const stats = stepAdaptive(s, t, {
      method: 'sdirk2',
      initialStep: h,
      maxStep: h,
      relativeTolerance: 0.2,
      displacementTolerance: 1,
      velocityTolerance: 1,
      newton: exact,
    });
    expect(stats.rejected).toBe(0);
    errors.push(Math.hypot((s.displacement[3]! - u) * 40, s.velocity[6]! - v));
  }
  close(errors, [0.001477252014979, 0.000368399561802, 0.000091972510175], 1e-10);
  expect(errors[0]! / errors[1]!).toBeGreaterThan(3.7);
  expect(errors[1]! / errors[2]!).toBeGreaterThan(3.7);
  expect(errors[2]!).toBeLessThan(0.00014);
}, 30000);

it('uses virgin fiber stiffness after yielding and restarts plastic state and consistent inertia across both solvers', () => {
  const setupFiber = (coefficient: number) =>
    setup(
      {
        damping: { beta: coefficient },
        spline: { degree: 2, massRule: 'consistent' },
        fiberSection: {
          vertices: [
            [-0.08, -0.04],
            [0.08, -0.04],
            [0.08, 0.04],
            [-0.08, 0.04],
          ],
          triangles: [
            [0, 1, 2],
            [0, 2, 3],
          ],
          materials: [{ young: 62500, shear: 25000, yield: 1000, hardening: 2500 }],
        },
      },
      [0, 0.5, 1]
    );
  const o = setupFiber(beta);
  const d = createSpatialBeam(o);
  d.load[12] = 13.6;
  solveSpatialBeam(d, { steps: 4, ...exact });
  expect(d.plasticHistory.some(Boolean)).toBe(true);
  d.velocity[6] = 0.5;
  d.velocity[12] = 1;
  const p = spatialBeamDamping(d);
  expect(p.power).toBeCloseTo(beta * 800, 10);
  for (const st of p.stations) expect(st.matrix[0]![0]).toBeCloseTo(beta * 800, 10);
  d.load.set([1, 0.2, -0.1, 0, 0.001, 0.003], 12);
  const c = spatialBeamCheckpoint(d);
  const src = {
    version: 1 as const,
    type: 'sparse-spatial-beam' as const,
    options: { ...o, checkpoint: c },
  };
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(serializeContinuum(src, format), format);
    if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
    expect(spatialBeamCheckpoint(s)).toEqual(c);
    expect(() => stepSparseSpatialBeam(s, 0.04, { ...exact, maxIterations: 1 })).toThrow();
    expect(spatialBeamCheckpoint(s)).toEqual(c);
    expect(() => stepAdaptive(s, 0.002, { initialStep: 0.001, maxAttempts: 1 })).toThrow(
      AdaptiveStepError
    );
    expect(spatialBeamCheckpoint(s)).toEqual(c);
    stepSparseSpatialBeam(s, 0.002, exact);
    restoreSpatialBeam(d, c);
    stepSpatialBeam(d, 0.002, exact);
    close(d.velocity, s.velocity, 1e-10);
    close(d.reaction, s.reaction, 1e-10);
    close(d.plasticHistory, s.plasticHistory);
    expect(spatialBeamDamping(s).power).toBeGreaterThan(0);
  }
  expect(() => restoreSpatialBeam(createSpatialBeam(setupFiber(beta / 2)), c)).toThrow(
    /Incompatible/
  );
}, 30000);

it('rejects incomplete, negative and overflowing section data, while omitted damping gives a zero operator', () => {
  for (const invalid of [
    {},
    { linear: [1] },
    { linear: [-1, ...linear.slice(1)] },
    { linear: [NaN, ...linear.slice(1)] },
    { beta: -0.12 },
    { beta: Infinity },
    { beta: 1e308 },
    { beta, other: 1 },
  ]) {
    expect(() => createSpatialBeam(setup({ damping: invalid }))).toThrow();
    expect(() => cosseratDampingResponse(K, invalid, K)).toThrow();
  }
  expect(() =>
    createSpatialBeam(setup({ damping: { beta, rateRule: 'velocity-gradient' } }))
  ).toThrow(/average/);
  expect(() =>
    createSpatialBeam(setup({ damping: JSON.parse('{"beta":0.02,"rateRule":"arbitrary"}') }))
  ).toThrow(/rateRule/);
  expect(() => cosseratDampingResponse(K, { beta }, [0])).toThrow();
  const c = [...linear];
  const b = createSpatialBeam(setup({ damping: { linear: c } }));
  c[0] = 0;
  b.velocity[6] = 1;
  expect(spatialBeamDamping(b).power).toBe(14);
  expect(() => spatialBeamDamping(b, undefined, undefined, new Float64Array(11))).toThrow();
  b.velocity[6] = NaN;
  expect(() => spatialBeamDamping(b)).toThrow();
  const m = createSparseSpatialBeam(setup({}));
  m.velocity[7] = 1;
  const r = spatialBeamDamping(m);
  expect(r.power).toBe(0);
  expect(r.stations).toHaveLength(0);
  close(r.internal, new Float64Array(12));
});
