import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  createSpatialShell,
  createSparseSpatialShell,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  spatialFaceTie,
  spatialBeamSlider,
  loadContinuum,
  serializeContinuum,
  type SpatialFaceTie,
  type SpatialBeamInput,
  type SpatialShellOptions,
  type SpatialBeam,
  type SparseSpatialBeam,
  type SpatialShell,
  type SparseSpatialShell,
} from '../src/index';
import { faceLaw } from '../src/continuum/spatial-face-tie';

type V = number[];
type Model = SpatialBeam | SparseSpatialBeam | SpatialShell | SparseSpatialShell;
const zero = [0, 0, 0],
  xyz = [0, 1, 2],
  nodes = [0, 1, 2, 3];
const clamp = Array<boolean>(6).fill(true),
  pin = [false, false, false, true, true, true];
const times = (v: V, k: number) => v.map((x) => x * k);
const add = (a: V, b: V) => a.map((x, k) => x + b[k]!);
const sub = (a: V, b: V) => a.map((x, k) => x - b[k]!);
const sum = (vs: V[]) => vs.reduce(add);
const cross = (a: V, b: V) =>
  xyz.map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const point = (f: Model, i: number) =>
  xyz.map((k) => f.rest[3 * i + k]! + f.displacement[3 * i + k]!);
const opts = { absoluteTolerance: 3e-11, relativeTolerance: 1e-12 };
const sparse = { ...opts, linear: { absoluteTolerance: 2e-15, relativeTolerance: 1e-12 } };
function close(a: ArrayLike<number>, b: ArrayLike<number>, tol = 2e-10) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
}
function balanced(f: Model, i = 0) {
  const t = spatialFaceTie(f, i);
  const forces = [t.force, ...t.reactions];
  const points = [t.node, ...t.face].map((n) => point(f, n));
  close(t.gap, zero);
  close(sum(forces), zero);
  close(sum(forces.map((a, k) => cross(points[k]!, a))), zero);
  return t;
}
function setup(mode = 1): SpatialBeamInput {
  const X = [0.07, -0.08, 0.14],
    Y = [0.92, 0.11, 0.15],
    Z = [0.2, 0.62, -0.1];
  const a = sub(Y, X),
    b = sub(Z, X),
    c = cross(a, b);
  const P = sum([
    X,
    times(a, 0.17),
    times(b, 0.36),
    times(c, [0, 0.14, -0.14, 0.24][mode]! / Math.hypot(...c)),
  ]);
  return {
    nodes: [P, X, Y, Z].map((position, j) => ({
      position,
      mass: [0.42, 0.81, 0.63, 0.88][j]!,
      inertia: 0.014,
    })),
    elements: [],
    faceTies: [{ node: 0, face: [1, 2, 3] }],
  };
}
it('transfers a pure offset couple to an oblique face with zero net load', () => {
  const p = setup(1),
    q = setup(2),
    F = [1.2, -0.61, 0.2];
  const base: SpatialBeamInput = {
    elements: [],
    nodes: [
      { ...p.nodes[0]!, fixed: pin, load: [...F, ...zero] },
      ...p.nodes.slice(1).map((n) => ({ ...n, fixed: clamp })),
      { ...q.nodes[0]!, fixed: pin, load: [...times(F, -1), ...zero] },
    ],
    faceTies: [
      { node: 0, face: [1, 2, 3] },
      { node: 4, face: [1, 2, 3] },
    ],
  };
  for (const make of [createSpatialBeam, createSparseSpatialBeam]) {
    const f = make(base);
    if (f.type === 'spatial-beam') solveSpatialBeam(f, opts);
    else solveSparseSpatialBeam(f, sparse);
    const t = balanced(f),
      u = balanced(f, 1);
    close(t.weights, [0.47, 0.17, 0.36]);
    close([t.offset, u.offset], [0.14, -0.14]);
    close(t.force, times(F, -1));
    close(u.force, F);
    const net = t.reactions.map((r, i) => add(r, u.reactions[i]!));
    close(sum(net), zero);
    close(sum(net.map((r, i) => cross(point(f, i + 1), r))), cross(times(t.normal, 0.28), F));
    for (const [i, r] of net.entries()) close(f.reaction.slice(6 * i + 6, 6 * i + 9), times(r, -1));
  }
});
it('differentiates the rotating normal and constraint forces at a distorted face', () => {
  const s = createSpatialBeam(setup());
  const law = faceLaw(s, s.faceState!);
  const x = Float64Array.from([
    0.02, 0.11, -0.05, 0.1, -0.03, 0.14, 0.22, 0.35, 0.01, -0.26, 0.11, 0.29, 0.57, 0.17, -0.56,
  ]);
  const evaluate = (x: Float64Array) => {
    const internal = new Float64Array(24),
      K = new Float64Array(27 * 27),
      u = x.slice(0, 12);
    const scalars = law.residual(
      u,
      s.displacement,
      s.velocity,
      1,
      0,
      x.slice(12),
      s.rotation,
      s.rotation,
      s.velocity,
      internal,
      (i, j, k) => {
        K[27 * i + j]! += k;
      }
    );
    return { K, r: [...internal, ...scalars] };
  };
  const { K } = evaluate(x);
  for (let j = 0; j < 15; j++) {
    const h = 1e-6,
      b = x.slice(),
      a = x.slice();
    b[j]! += h;
    a[j]! -= h;
    const fd = times(sub(evaluate(b).r, evaluate(a).r), 1 / (2 * h));
    const k = j < 12 ? 6 * Math.floor(j / 3) + (j % 3) : j + 12;
    close(
      fd,
      fd.map((_, i) => K[i * 27 + k]!),
      2e-9
    );
  }
});
it('keeps the signed material offset through a large rigid tilt and vertex reversal', () => {
  const input = setup(),
    t = input.faceTies![0]!;
  const f = createSpatialBeam({ ...input, faceTies: [t, { node: 0, face: [1, 3, 2] }] });
  const rotate = (v: V) => [v[0]!, v[2]!, -v[1]!];
  const before = spatialFaceTie(f, 0);
  for (const j of nodes) {
    const x = point(f, j);
    f.displacement.set(add(sub(rotate(x), x), [3, -2, 1]), 3 * j);
  }
  const after = spatialFaceTie(f, 0),
    rev = spatialFaceTie(f, 1);
  close(after.gap, zero);
  close(rev.gap, zero);
  close(after.normal, rotate(before.normal));
  close(rev.normal, times(after.normal, -1));
  close(after.target, rev.target);
  close([after.offset, rev.offset], [0.14, -0.14]);
});

function panel(): SpatialShellOptions {
  return {
    nodes: [
      { position: [0, 0, 0], fixed: clamp },
      { position: [1, 0, 0] },
      { position: [1, 1, 0] },
      { position: [0, 1, 0], fixed: clamp },
      {
        position: [0.7, 0.2, 0.1],
        mass: 0.02,
        inertia: 0.0001,
        fixed: pin,
        load: [0.08, -0.02, -0.3, 0, 0, 0],
      },
    ],
    elements: [{ nodes: [0, 1, 2, 3], young: 60000, poisson: 0.2, density: 1, thickness: 0.1 }],
    faceTies: [{ node: 4, face: [0, 1, 2] }],
  };
}
it('loads a flexible shell through an eccentric attachment, committing only accepted substeps', () => {
  const ref = createSpatialShell(panel()),
    sparseShell = createSparseSpatialShell(panel());
  solveSpatialShell(ref, { steps: 3, ...opts });
  solveSparseSpatialShell(sparseShell, { steps: 3, ...sparse });
  const t = balanced(ref);
  close(t.force, [-0.08, 0.02, 0.3]);
  close(t.weights, [0.3, 0.5, 0.2]);
  close(t.reactions.flat(), balanced(sparseShell).reactions.flat());
  close(ref.displacement, sparseShell.displacement);
  expect(t.position[2]!).toBeLessThan(0.099);
  expect(Math.abs(t.normal[0]!)).toBeGreaterThan(1e-4);
  const f = loadContinuum(
    serializeContinuum({ version: 1, type: 'spatial-shell', options: panel() }, 'yaml'),
    'yaml'
  );
  if (f.type !== 'spatial-shell') throw Error(f.type);
  const before = spatialFaceTie(f, 0);
  expect(() =>
    stepAdaptive(f, 0.003, {
      maxAttempts: 1,
      relativeTolerance: 1e-13,
      velocityTolerance: 1e-14,
      displacementTolerance: 1e-14,
    })
  ).toThrow();
  expect(spatialFaceTie(f, 0)).toEqual(before);
  expect(f.time).toBe(0);
  stepAdaptive(f, 0.0005, {
    method: 'backward-euler',
    maxStep: 0.00025,
    velocityTolerance: 2,
    displacementTolerance: 2,
    angularVelocityTolerance: 2,
  });
  expect(f.time).toBeCloseTo(0.0005, 12);
  expect(Math.hypot(...balanced(f).force)).toBeGreaterThan(0.01);
}, 30000);

it('solves both a slider and a face tie and resumes on the other solver', () => {
  const base: SpatialBeamInput = {
    nodes: [
      { position: zero, fixed: clamp },
      { position: [0.5, 0, 0] },
      { position: [1, 0, 0] },
      { position: [0, 1, 0], fixed: clamp, mass: 1, inertia: 1 },
      { position: [0.6, 0.2, 0.07], mass: 0.3, inertia: 0.02, load: [0.07, 0.11, -0.2, ...zero] },
    ],
    elements: [
      {
        nodes: [0, 1, 2],
        up: [0, 1, 0],
        young: 1000,
        shear: 400,
        density: 1.25,
        area: 0.8,
        iy: 0.001,
        iz: 0.002,
        torsion: 0.003,
        shearRigidity: [40, 24],
        cosserat: { spline: { degree: 2 } },
      },
    ],
    sliders: [{ member: 0, position: [0.4, 0, 0] }],
    faceTies: [{ node: 4, face: [0, 2, 3] }],
  };
  const f = createSpatialBeam(base);
  stepSpatialBeam(f, 0.002, opts);
  const checkpoint = spatialBeamCheckpoint(f);
  const t = balanced(f),
    slider = spatialBeamSlider(f, 0);
  expect(Math.hypot(...t.force)).toBeGreaterThan(0.01);
  expect(Math.hypot(...slider.force)).toBeGreaterThan(0.01);
  expect(() => stepSpatialBeam(f, 0.2, { ...opts, steps: 2, maxIterations: 1 })).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(checkpoint);
  stepSpatialBeam(f, 0.002, opts);
  for (const format of ['json', 'yaml'] as const) {
    const options = { ...base, checkpoint };
    const g = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options }, format),
      format
    );
    if (g.type !== 'sparse-spatial-beam') throw Error(g.type);
    expect(spatialFaceTie(g, 0)).toEqual(t);
    expect(spatialBeamSlider(g, 0)).toEqual(slider);
    stepSparseSpatialBeam(g, 0.002, sparse);
    close(f.displacement, g.displacement);
    close(f.velocity, g.velocity);
    close(balanced(f).force, balanced(g).force);
    close(spatialBeamSlider(f, 0).force, spatialBeamSlider(g, 0).force);
    const accepted = spatialBeamCheckpoint(g);
    expect(() => restoreSpatialBeam(g, { ...accepted, faceMultipliers: [0, NaN, 0] })).toThrow();
    const invalid = Array.from(accepted.displacement);
    invalid.splice(6, 3, -1, 0, 0);
    expect(() => restoreSpatialBeam(g, { ...accepted, displacement: invalid })).toThrow();
    expect(spatialBeamCheckpoint(g)).toEqual(accepted);
  }
}, 30000);
it('rejects ambiguous geometry, invalid descriptors and invalid query indices', () => {
  const make = (tie: SpatialFaceTie) => createSpatialBeam({ ...setup(), faceTies: [tie] });
  const tie = { node: 0, face: [1, 2, 3] };
  for (const bad of [
    { face: [1, 1, 3] },
    { face: [1, 0, 3] },
    { face: [1, 2, 4] },
    { node: -1 },
    { node: 0.2 },
    { weights: [1, -0.1, 0.1] },
    { weights: [1, 0.1, 0.1] },
    { offset: Infinity },
  ]) {
    expect(() => make({ ...tie, ...bad })).toThrow();
  }
  const base = setup(),
    nodes = [...base.nodes];
  nodes[1] = nodes[2]!;
  expect(() => createSpatialBeam({ ...base, nodes })).toThrow();
  nodes[1] = base.nodes[1]!;
  nodes[0] = { ...nodes[0]!, position: [5, 5, 5] };
  expect(() => createSpatialBeam({ ...base, nodes })).toThrow();
  const f = make({ ...tie, weights: [0.1, 0.4, 0.5], offset: -0.2 });
  const t = spatialFaceTie(f, 0);
  close(t.weights, [0.1, 0.4, 0.5]);
  close([t.offset], [-0.2]);
  expect(Math.hypot(...t.gap)).toBeGreaterThan(0.2);
  expect(() => spatialFaceTie(f, -1)).toThrow();
});
const reference = readFileSync(new URL('fixtures/chrono-face-tie.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
it('tracks four native ChLinkNodeFace histories including signed offsets, unloading and reversal', () => {
  expect(reference).toHaveLength(48);
  let s: SpatialBeam | SparseSpatialBeam = createSpatialBeam(setup());
  for (const row of reference) {
    const mode = row[0]!,
      h = row[1]!;
    const take = (i: number) => row.slice(i, i + 3);
    if (row[2] === 1) {
      s = (mode % 2 ? createSparseSpatialBeam : createSpatialBeam)(setup(mode));
      const t = spatialFaceTie(s, 0);
      close([t.weights[1]!, t.weights[2]!, t.offset], take(4), 3e-15);
    }
    for (const j of nodes) s.load.set(take(16 + j * 12), j * 6);
    if (s.type === 'spatial-beam') stepSpatialBeam(s, h, opts);
    else stepSparseSpatialBeam(s, h, sparse);
    const tie = balanced(s),
      forces = [tie.force, ...tie.reactions];
    for (const j of nodes) {
      close(point(s, j), take(19 + 12 * j), 1e-10);
      close(s.velocity.slice(6 * j, 6 * j + 3), take(22 + 12 * j), 1e-9);
      close(forces[j]!, take(25 + 12 * j), 1e-8);
    }
  }
}, 30000);
