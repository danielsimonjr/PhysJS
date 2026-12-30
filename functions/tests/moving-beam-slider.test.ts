import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  solveSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  spatialBeamSlider,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  spatialBeamResponse,
  spatialBeamInertia,
  serializeContinuum,
  loadContinuum,
  type SpatialBeam,
  type SparseSpatialBeam,
  type SpatialBeamInput,
  type SpatialBeamSlider,
} from '../src/index';
type Model = SpatialBeam | SparseSpatialBeam;
type V = number[];
const reference = readFileSync(
  new URL('fixtures/chrono-moving-slider.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(',').map(Number));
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
const opts = { relativeTolerance: 1e-11, absoluteTolerance: 1e-10 };
const sparse = { ...opts, linear: { relativeTolerance: 1e-12, absoluteTolerance: 1e-15 } };
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-9) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
};
const vector = (x: ArrayLike<number>) => Array.from(x);
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const add = (a: V, b: V) => a.map((x, i) => x + b[i]!);
const times = (a: V, b: number) => a.map((x) => x * b);
const cross = (a: V, b: V) =>
  [0, 1, 2].map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const zeros = [0, 0, 0];
const position = (f: Model, i: number) =>
  add(vector(f.rest.slice(i * 3, i * 3 + 3)), vector(f.displacement.slice(i * 3, i * 3 + 3)));
function setup(
  mode: number,
  degree: 2 | 3,
  rule: 'normal' | 'chrono-10' = 'normal'
): SpatialBeamInput {
  const n = 3,
    frame = n + degree;
  const controls = Array.from({ length: frame }, (_, i) => {
    let x = 0;
    for (let k = 1; k <= degree; k++) x += Math.max(0, Math.min(n, i + k - degree)) / n;
    return { position: [x / degree, 0, 0], fixed: Array<boolean>(6).fill(mode < 3 && !i) };
  });
  const position = [mode === 4 ? 0.6 : 0.4, 0, 0];
  const arm = mode === 1 ? zeros : mode === 2 ? [-0.06, -0.035, 0.04] : [0.06, 0.035, -0.04];
  const body = { position: sub(position, arm), mass: 0.6, inertia: 0.015 };
  const slider: SpatialBeamSlider = { member: 0, position, frame, rule };
  const native = rule === 'chrono-10';
  return {
    nodes: [...controls, body],
    sliders: [slider],
    elements: [
      {
        ...mat,
        nodes: controls.map((_, i) => i),
        cosserat: {
          momentRule: native ? 'average' : 'variational',
          spline: { degree, massRule: 'equal', rotationRule: native ? 'span-log' : 'cumulative' },
        },
      },
    ],
    rotaryRule: native ? 'chrono-10' : 'world',
  };
}
function balance(f: Model) {
  let P = zeros,
    H = zeros;
  const vectors: V[] = [];
  for (let i = 0; i < f.mass.length / 6; i++) {
    const q = spatialBeamInertia(f, i);
    vectors.push(q.linearMomentum);
    P = add(P, q.linearMomentum);
    H = add(H, add(cross(position(f, i), q.linearMomentum), q.angularMomentum));
  }
  return { P, H, vectors };
}
it('balances the moving force and eccentric couple, with no spurious slider work', () => {
  const f = createSpatialBeam(setup(0, 2)),
    j = 5;
  const dt = 0.006,
    force = [-0.04, 0.3, 0.1],
    moment = [0.024, -0.03, 0.1];
  f.load.set([...force, ...moment], 6 * j);
  for (let k = 0; k < 5; k++) {
    const old = spatialBeamInertia(f, j);
    stepSpatialBeam(f, dt, opts);
    const now = spatialBeamInertia(f, j);
    const r = spatialBeamSlider(f, 0);
    expect(r.frame).toBe(j);
    close(r.point, r.position);
    close(r.frameMoment!, cross(sub(r.point, position(f, j)), r.reaction));
    close(add(force, r.reaction), times(sub(now.linearMomentum, old.linearMomentum), 1 / dt));
    close(
      add(moment, r.frameMoment!),
      times(sub(now.angularMomentum, old.angularMomentum), 1 / dt)
    );
    expect(dot(r.force, r.tangent)).toBeCloseTo(0, 12);
  }
}, 30000);
it('recovers the work derivative of a prescribed finite rotation on an attached eyelet', () => {
  const base = setup(0, 2);
  function run(theta: number) {
    const nodes = base.nodes.map((node, i) =>
      i !== 5
        ? node
        : { ...node, fixed: Array<boolean>(6).fill(true), prescribed: [0, 0, 0, 0, 0, theta] }
    );
    const f = createSpatialBeam({ ...base, nodes });
    solveSpatialBeam(f, { ...opts, steps: 3 });
    return f;
  }
  const a = 0.27,
    d = 1e-6;
  const f = run(a),
    r = spatialBeamSlider(f, 0);
  const energy = (theta: number) => spatialBeamResponse(run(theta)).elastic;
  const m = (energy(a + d) - energy(a - d)) / (2 * d);
  expect(-r.frameMoment![2]!).toBeCloseTo(m, 6);
  expect(f.reaction[35]!).toBeCloseTo(m, 6);
  close(
    r.position,
    add(position(f, 5), [
      0.06 * Math.cos(a) - 0.035 * Math.sin(a),
      0.035 * Math.cos(a) + 0.06 * Math.sin(a),
      -0.04,
    ])
  );
}, 30000);
it('preserves free-system linear impulse and the discrete angular balance during sliding', () => {
  const dt = 0.006,
    f = createSparseSpatialBeam(setup(4, 2));
  f.velocity[30] = 2;
  f.velocity[34] = 0.8;
  for (let i = 0; i < 8; i++) {
    const before = balance(f);
    stepSparseSpatialBeam(f, dt, sparse);
    const after = balance(f);
    const exchange = before.vectors.reduce(
      (sum, p, j) => add(sum, cross(vector(f.velocity.slice(6 * j, 6 * j + 3)), p)),
      zeros
    );
    close(after.P, before.P);
    close(after.H, add(before.H, times(exchange, dt)));
    close(spatialBeamSlider(f, 0).offset, zeros);
  }
  expect(spatialBeamSlider(f, 0).element).toBe(2);
}, 30000);
it('restarts a rotating guide on another solver and rejects invalid frame nodes and checkpoints', () => {
  const base = setup(0, 2);
  const f = createSpatialBeam(base);
  f.load[35] = 0.05;
  stepSpatialBeam(f, 0.01, opts);
  const checkpoint = spatialBeamCheckpoint(f);
  const initial = spatialBeamSlider(f, 0);
  expect(() => stepSpatialBeam(f, 0.1, { ...opts, maxIterations: 1 })).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(checkpoint);
  stepSpatialBeam(f, 0.01, opts);
  for (const fmt of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...base, checkpoint } },
        fmt
      ),
      fmt
    );
    if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
    expect(spatialBeamSlider(s, 0)).toEqual(initial);
    stepSparseSpatialBeam(s, 0.01, sparse);
    close(f.displacement, s.displacement);
    close(f.rotation, s.rotation);
    close(f.velocity, s.velocity);
    close(spatialBeamSlider(f, 0).frameMoment!, spatialBeamSlider(s, 0).frameMoment!);
  }
  const fixed = createSpatialBeam({ ...base, sliders: [{ member: 0, position: [0.4, 0, 0] }] });
  expect(() => restoreSpatialBeam(fixed, checkpoint)).toThrow();
  for (const frame of [-1, 4, 6, 0.25]) {
    expect(() =>
      createSpatialBeam({ ...base, sliders: [{ member: 0, frame, position: [0.4, 0, 0] }] })
    ).toThrow();
  }
}, 30000);
// Transport a world vector into the previous orientation using the
// transpose of the scalar-first unit quaternion's rotation matrix.
function local(q: V, v: V) {
  const a = times(q.slice(1), -1),
    b = times(cross(a, v), 2);
  return add(v, add(times(b, q[0]!), cross(a, b)));
}
it('tracks native ChBody rotations, momentum and signed eccentric reactions under drive and handoff', () => {
  expect(reference).toHaveLength(26);
  let f: Model = createSpatialBeam(setup(0, 2)),
    previous = [1, 0, 0, 0];
  for (const r of reference) {
    const mode = r[0]!,
      h = r[2]!,
      step = r[3]!;
    const take = (i: number, n = 3) => r.slice(i, i + n);
    if (step === 1) {
      const make = mode === 2 || mode === 4 ? createSparseSpatialBeam : createSpatialBeam;
      f = make(setup(mode, 2, 'chrono-10'));
      previous = [1, 0, 0, 0];
      if (mode === 4) f.velocity[30] = 2;
    }
    f.load.set(take(4), 24);
    f.load.set(take(7), 30);
    f.localTorque.set(local(vector(f.rotation.slice(-4)), take(10)), 15);
    if (f.type === 'spatial-beam') stepSpatialBeam(f, h, opts);
    else stepSparseSpatialBeam(f, h, sparse);
    const q = take(25, 4);
    const s = spatialBeamSlider(f, 0);
    const bodyMoment = local(previous, take(41));
    const worldMoment = local([q[0]!, ...times(q.slice(1), -1)], bodyMoment);
    const rapid = mode === 5;
    close(worldMoment, cross(sub(take(35), take(19)), take(38)), 1e-12);
    close(f.rotation.slice(-4), q, rapid ? 2e-8 : 1e-10);
    close(f.velocity.slice(-3), take(29), rapid ? 4e-7 : 1e-9);
    close(position(f, 5), take(19), rapid ? 1e-8 : 1e-10);
    close(s.position, take(32), rapid ? 1.2e-8 : 1e-10);
    close(s.reaction, take(38), rapid ? 2e-6 : 2e-9);
    close(s.frameMoment!, worldMoment, rapid ? 1.5e-7 : 1.5e-10);
    expect(s.parameter).toBeCloseTo(r[50]!, 10);
    const { P, H } = balance(f);
    close(P, take(44), 2e-10);
    close(H, take(47), 2e-10);
    previous = q;
  }
}, 30000);
