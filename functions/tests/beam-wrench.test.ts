import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  spatialBeamWrench,
  setSpatialBeamWrench,
  spatialBeamSplineLoad,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type SpatialBeamInput,
  type SpatialBeamWrench,
  type SpatialBeam,
  type SparseSpatialBeam,
} from '../src/index';
import { wrenchLaw } from '../src/continuum/beam-wrench';

type V = number[];
type Model = SpatialBeam | SparseSpatialBeam;
const xyz = [0, 1, 2],
  zero = [0, 0, 0],
  none = Array<number>(6).fill(0),
  clamp = Array<boolean>(6).fill(true);
const times = (a: V, k: number) => a.map((x) => x * k);
const add = (a: V, b: V) => a.map((x, k) => x + b[k]!);
const sub = (a: V, b: V) => a.map((x, k) => x - b[k]!);
const unit = (a: V) => times(a, 1 / Math.hypot(...a));
const inner = (a: V, b: V) => a.reduce((v, x, i) => v + x * b[i]!, 0);
const sum = (a: V[]) => a.reduce(add);
const cross = (a: V, b: V) =>
  xyz.map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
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
const opts = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 };
const sparse = { ...opts, linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 } };
const F = [1.8, 1.4, -1.9],
  M = [0.24, -0.12, 0.08],
  L = [...F, ...M],
  offset = [0.04, 0.075, -0.03];
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
};
function setup(wrenches: SpatialBeamWrench[], fixed = true, native = false): SpatialBeamInput {
  const nodes = [0, 1 / 6, 0.5, 5 / 6, 1].map((x, i) => ({
    position: [x, 0, 0],
    fixed: Array<boolean>(6).fill(fixed && !i),
  }));
  const spline = {
    degree: 2 as const,
    ...(native && { massRule: 'equal' as const, rotationRule: 'span-log' as const }),
  };
  return {
    nodes,
    elements: [
      {
        ...mat,
        nodes: [0, 1, 2, 3, 4],
        cosserat: { spline, ...(native && { momentRule: 'average' as const }) },
      },
    ],
    wrenches,
    ...(native && { rotaryRule: 'chrono-10' as const }),
  };
}
function deform(f: Model) {
  for (let i = 0; i < 5; i++) {
    f.displacement.set([0.03 * i, 0.25 * Math.sin(i), i * i * 0.014], 3 * i);
    f.rotation.set(quaternionFromAxisAngle(unit([1 + i, 1 - i, 1]), i * 0.38 - 0.2), 4 * i);
  }
}
function balance(f: Model, index = 0) {
  const r = spatialBeamWrench(f, index);
  close(sum(r.stations.map((p) => p.force)), r.force);
  close(sum(r.stations.map((p) => add(p.couple, cross(p.position, p.force)))), r.moment);
  close(r.nodal, r.projected);
  return r;
}

it('projects an offset point at a span transition and integrates a partial line in reference metres', () => {
  const a = 0.18,
    b = 0.87;
  const input = setup([
    { member: 0, at: 1 / 3, wrench: L, offset },
    { member: 0, interval: [a, b], wrench: L, offset },
  ]);
  const f = createSpatialBeam(input);
  const first = balance(f),
    line = balance(f, 1);
  expect(first.stations).toHaveLength(1);
  expect(first.stations[0]!.element).toBe(1);
  expect(line.stations).toHaveLength(9);
  close(first.force, F);
  close(first.moment, add(M, cross(add([1 / 3, 0, 0], offset), F)));
  close(line.force, times(F, b - a));
  close(line.moment, times(add(M, cross(add([0.5 * (a + b), 0, 0], offset), F)), b - a));
  setSpatialBeamWrench(f, 0, L, 1);
  const point = balance(f);
  close(point.stations[0]!.position, add([1, 0, 0], offset));
  setSpatialBeamWrench(f, 0, L, 0);
  close(balance(f).stations[0]!.position, offset);
});
it('uses material arc length and normalized knots on a curved nonuniform spline', () => {
  const options = setup([
    { member: 0, at: 0.6, wrench: L },
    { member: 0, interval: [0.1, 0.8], wrench: L },
  ]);
  const nodes = [
    [0, 0, 0],
    [0.22, 0.18, 0],
    [0.42, 0.29, 0.18],
    [0.66, 0.45, 0.26],
    [1, 0.13, 0.22],
  ].map((position) => ({ position }));
  const f = createSpatialBeam({
    ...options,
    nodes,
    elements: [
      {
        ...mat,
        nodes: [0, 1, 2, 3, 4],
        cosserat: { spline: { degree: 2, knots: [-1, -1, -1, 0, 2, 3, 3, 3] } },
      },
    ],
  });
  const r = balance(f);
  expect(r.stations[0]!.element).toBe(1);
  expect(r.stations[0]!.t).toBeCloseTo(0.7, 13);
  close(r.nodal.slice(6, 24), spatialBeamSplineLoad(f, 1, 0.7, L));
  const line = balance(f, 1);
  // Exact arc length from the norm of a piecewise linear derivative.
  // |u+t d| = |d| sqrt((t+r)^2+c) on each clipped quadratic span.
  const knots = [-1, -1, -1, 0, 2, 3, 3, 3];
  const tangent = (k: number) =>
    times(sub(nodes[k + 1]!.position, nodes[k]!.position), 2 / (knots[k + 3]! - knots[k + 1]!));
  let arc = 0;
  for (const [i, [a, b, width]] of [
    [0.4, 1, 1],
    [0, 1, 2],
    [0, 0.2, 1],
  ].entries()) {
    const u = tangent(i),
      d = sub(tangent(i + 1), u);
    const r = inner(u, d) / inner(d, d),
      c = (Math.hypot(...cross(d, u)) / inner(d, d)) ** 2;
    const primitive = (x: number) =>
      0.5 * Math.hypot(...d) * (x * Math.hypot(x, Math.sqrt(c)) + c * Math.asinh(x / Math.sqrt(c)));
    arc += width! * (primitive(b! + r) - primitive(a! + r));
  }
  close([arc], [0.607784533], 2e-9);
  close(line.force, times(F, arc), 1.1e-6);
});
it('preserves local virtual work with rotating eccentric arms under noncommuting nodal rotations', () => {
  const f = createSpatialBeam(
    setup([
      { member: 0, interval: [0.22, 0.96], wrench: L, frame: 'section', offset },
      { member: 0, at: 0.41, wrench: L, offset },
    ])
  );
  deform(f);
  const direction = Array.from(f.velocity, (_, i) => Math.sin(0.42 * i + 0.3));
  for (const index of [0, 1]) {
    const r = balance(f, index);
    const sample = (h: number) => {
      const q = f.rotation.slice(),
        u = f.displacement.slice();
      for (let i = 0; i < 5; i++) {
        const d = direction.slice(i * 6 + 3, i * 6 + 6);
        const dq = quaternionFromAxisAngle(unit(d), h * Math.hypot(...d));
        q.set(quaternionMultiply(dq, Array.from(q.slice(i * 4, i * 4 + 4))), i * 4);
        for (const k of xyz) u[3 * i + k]! += h * direction[i * 6 + k]!;
      }
      return spatialBeamWrench({ ...f, rotation: q, displacement: u }, index).stations;
    };
    const h = 2e-6,
      left = sample(-h),
      right = sample(h);
    let work = 0;
    for (const [i, p] of r.stations.entries()) {
      const d = (a: V, b: V) => times(sub(a, b), 0.5 / h);
      const dr = d(right[i]!.position, left[i]!.position);
      const spin = times(
        sum(p.axes.map((v, k) => cross(v, d(right[i]!.axes[k]!, left[i]!.axes[k]!)))),
        0.5
      );
      work += inner(p.force, dr) + inner(p.couple, spin);
    }
    close([inner(direction, Array.from(r.nodal))], [work], 2e-9);
  }
});
it('matches all angular load tangent columns under follower and world loads, including native mapping', () => {
  for (const convention of ['variational', 'chrono-10'] as const) {
    const f = createSpatialBeam(
      setup([
        { member: 0, interval: [0.21, 0.61], wrench: L, offset, frame: 'section', convention },
        { member: 0, at: 0.43, wrench: L, offset, convention },
      ])
    );
    deform(f);
    const n = f.load.length,
      K = new Float64Array(n * n),
      w = new Float64Array(n);
    const project = wrenchLaw(f, f.wrenchState!, new Map());
    project(f.displacement, f.rotation, 1, true, w, (i, j, v) => {
      K[n * i + j]! += v;
    });
    const sample = (node: number, k: number, h: number) => {
      const q = f.rotation.slice();
      const spin = quaternionFromAxisAngle(
        xyz.map((j) => (j === k ? 1 : 0)),
        h
      );
      q.set(quaternionMultiply(spin, Array.from(q.slice(4 * node, 4 * node + 4))), 4 * node);
      const g = { ...f, rotation: q };
      return add(
        Array.from(spatialBeamWrench(g, 0).nodal),
        Array.from(spatialBeamWrench(g, 1).nodal)
      );
    };
    close(w, sample(0, 0, 0));
    const h = 2e-6;
    for (let node = 0; node < 5; node++)
      for (const k of xyz) {
        const fd = times(sub(sample(node, k, -h), sample(node, k, h)), 0.5 / h);
        close(
          fd,
          fd.map((_, i) => K[n * i + node * 6 + 3 + k]!),
          1e-8
        );
      }
  }
}, 30000);
it('transfers the integrated force and moment to the clamp during nonlinear static increments', () => {
  const options = setup([
    { member: 0, at: 0.8, wrench: times(L, 0.19), frame: 'section', offset },
    { member: 0, interval: [0.13, 0.91], wrench: times(L, -0.1), offset },
  ]);
  const a = createSpatialBeam(options),
    b = createSparseSpatialBeam(options);
  solveSpatialBeam(a, { ...opts, steps: 4 });
  solveSparseSpatialBeam(b, { ...sparse, steps: 4 });
  close(a.displacement, b.displacement);
  close(a.rotation, b.rotation);
  for (const f of [a, b]) {
    const r = balance(f),
      q = balance(f, 1);
    close(f.reaction.slice(0, 3), times(add(r.force, q.force), -1), 2e-9);
    close(f.reaction.slice(3, 6), times(add(r.moment, q.moment), -1), 2e-9);
    expect(Math.abs(r.force[1]! - 0.19 * F[1]!)).toBeGreaterThan(0.001);
    setSpatialBeamWrench(f, 0, none, 0.42);
    setSpatialBeamWrench(f, 1, none);
    if (f.type === 'spatial-beam') solveSpatialBeam(f, { ...opts, steps: 4 });
    else solveSparseSpatialBeam(f, { ...sparse, steps: 4 });
    close(f.displacement, new Float64Array(15), 2e-9);
  }
}, 30000);
it('integrates a two-node Cosserat line load and rolls back a failed solve', () => {
  const input: SpatialBeamInput = {
    nodes: [{ position: zero, fixed: clamp }, { position: [2, 0, 0] }],
    elements: [{ ...mat, nodes: [0, 1], cosserat: {} }],
    wrenches: [{ member: 0, interval: [0, 1], wrench: [4, 0, 0, ...zero] }],
  };
  const f = createSpatialBeam(input);
  solveSpatialBeam(f, opts);
  close(f.reaction.slice(0, 3), [-8, 0, 0]);
  close(f.displacement.slice(3), [(4 * 2) / (1000 * 0.8), 0, 0]);
  setSpatialBeamWrench(f, 0, L);
  const before = spatialBeamCheckpoint(f);
  expect(() => solveSpatialBeam(f, { maxIterations: 1, ...opts })).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(before);
  expect(() => createSpatialBeam({ ...input, elements: [{ ...mat, nodes: [0, 1] }] })).toThrow();
});
it('moves across knots, adapting and resuming from JSON and YAML with pending targets', () => {
  const base = setup([{ member: 0, at: 0.17, wrench: L, offset, frame: 'section' }]);
  const f = createSpatialBeam(base);
  stepSpatialBeam(f, 0.001, opts);
  setSpatialBeamWrench(f, 0, times(L, -0.4), 0.83);
  const checkpoint = spatialBeamCheckpoint(f);
  const old = spatialBeamWrench(f, 0, 'accepted'),
    next = balance(f);
  expect(old.stations[0]!.parameter).toBe(0.17);
  expect(next.stations[0]!.parameter).toBe(0.83);
  expect(() =>
    stepAdaptive(f, 0.003, {
      maxAttempts: 1,
      relativeTolerance: 1e-13,
      velocityTolerance: 1e-14,
      displacementTolerance: 1e-14,
    })
  ).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(checkpoint);
  stepSpatialBeam(f, 0.002, { ...opts, steps: 4 });
  for (const format of ['json', 'yaml'] as const) {
    const options = { ...base, checkpoint };
    const g = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options }, format),
      format
    );
    if (g.type !== 'sparse-spatial-beam') throw Error(g.type);
    expect(spatialBeamWrench(g, 0, 'accepted')).toEqual(old);
    expect(spatialBeamWrench(g, 0)).toEqual(next);
    stepSparseSpatialBeam(g, 0.002, { ...sparse, steps: 4 });
    close(g.displacement, f.displacement);
    close(g.rotation, f.rotation);
    const accepted = spatialBeamCheckpoint(g);
    for (const bad of [{ wrenchTarget: [1] }, { wrenchAt: [3] }, { previousWrenchAt: [NaN] }]) {
      expect(() => restoreSpatialBeam(g, { ...accepted, ...bad })).toThrow();
      expect(spatialBeamCheckpoint(g)).toEqual(accepted);
    }
  }
  const a = createSpatialBeam({ ...base, checkpoint });
  stepAdaptive(a, 0.002, {
    method: 'backward-euler',
    maxStep: 0.001,
    relativeTolerance: 0.1,
    velocityTolerance: 2,
    displacementTolerance: 2,
    angularVelocityTolerance: 2,
  });
  close(a.displacement, f.displacement, 1e-8);
  expect(spatialBeamWrench(a, 0, 'accepted').stations[0]!.parameter).toBeCloseTo(0.83, 13);
}, 30000);
it('validates shape, frame and target edits before mutating the load path', () => {
  const point = { member: 0, at: 0.3, wrench: L };
  for (const bad of [
    { member: 1 },
    { at: Infinity },
    { at: -0.2 },
    { at: 1.1 },
    { frame: 'fixed' },
    { wrench: [1, 2, 3] },
    { interval: [0, 1] },
    { at: undefined },
    { at: undefined, interval: [0.5, 0.5] },
    { at: undefined, interval: [0.2, 8] },
    { offset: [0, NaN, 0] },
    { convention: 'custom' },
  ])
    expect(() => createSpatialBeam(setup([{ ...point, ...bad } as SpatialBeamWrench]))).toThrow();
  const f = createSpatialBeam(setup([point, { member: 0, interval: [0, 1], wrench: L }]));
  const before = spatialBeamCheckpoint(f);
  expect(() => setSpatialBeamWrench(f, 0, none, -2)).toThrow();
  expect(() => setSpatialBeamWrench(f, 0, [Infinity], 0.43)).toThrow();
  expect(() => setSpatialBeamWrench(f, 1, none, 0.43)).toThrow();
  expect(() => spatialBeamWrench(f, 0.5)).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(before);
});
const native = readFileSync(new URL('fixtures/chrono-beam-wrench.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
for (const fixed of [false, true])
  it(`replays native ${fixed ? 'clamped' : 'free'} ChLoadBeamWrench, line loads and moving offsets`, () => {
    const rows = native.filter((r) => !!r[0] === fixed);
    expect(rows).toHaveLength(64);
    let s: Model = createSpatialBeam(setup([]));
    for (const r of rows) {
      const mode = r[1]!,
        h = r[2]!,
        step = r[3]!,
        x = r[4]!;
      if (step === 1) {
        const wrench: SpatialBeamWrench = {
          member: 0,
          convention: 'chrono-10',
          wrench: none,
          ...(mode % 2 ? { interval: [0, 1] } : { at: 0.14 }),
          ...(mode >= 4 && { frame: 'section', offset }),
        };
        const input = setup([wrench], fixed, true);
        s = mode % 2 ? createSparseSpatialBeam(input) : createSpatialBeam(input);
      }
      setSpatialBeamWrench(s, 0, r.slice(5, 11), mode % 2 ? undefined : x);
      if (s.type === 'spatial-beam') stepSpatialBeam(s, h, opts);
      else stepSparseSpatialBeam(s, h, sparse);
      close(add([1, 0, 0], Array.from(s.displacement.slice(-3))), r.slice(11, 14), 1e-10);
      close(s.velocity.slice(-6, -3), r.slice(14, 17), 2e-9);
      close(s.rotation.slice(-4), r.slice(17, 21), 2e-10);
      close(s.velocity.slice(-3), r.slice(21, 24), 2e-8);
      const result = spatialBeamWrench(s, 0);
      close(result.projected.slice(6, 9), r.slice(24, 27), 2e-9);
      close(result.nodal.slice(6, 9), r.slice(27, 30), 2e-9);
      if (fixed && step === 1 && mode === 0) {
        close([result.projected[6]!, result.nodal[6]!], [1.14192, 0.41472]);
        const ordinary = balance(
          createSpatialBeam(setup([{ member: 0, at: x, wrench: r.slice(5, 11) }]))
        );
        close([ordinary.nodal[6]!], [1.14192]);
      }
    }
  }, 30000);
