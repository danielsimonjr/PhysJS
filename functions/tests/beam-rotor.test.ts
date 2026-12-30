import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
  quaternionRotate as rotate,
  quaternionConjugate as inverse,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamInertia,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  serializeContinuum,
  loadContinuum,
  type SpatialBeamInput,
  type SpatialBeam,
  type SparseSpatialBeam,
} from '../src/index';
import { bodyInertiaLaw } from '../src/continuum/beam-rotor';
import { rotationVector } from '../src/multibody/spherical';
const settings = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 };
const zero = [0, 0, 0],
  X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  locked = Array<boolean>(6).fill(true);
const tensor = [
  [0.5, 0.07, -0.03],
  [0.07, 0.6, 0.05],
  [-0.03, 0.05, 0.8],
];
const diag = (a: number, b: number, c: number) => [
  [a, 0, 0],
  [0, b, 0],
  [0, 0, c],
];
function close(x: ArrayLike<number>, y: ArrayLike<number>, eps = 1e-10) {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (v, i) => Math.abs(v - y[i]!)))).toBeLessThan(eps);
}
function input(mode = 2, rotaryRule: 'world' | 'chrono-10' = 'chrono-10'): SpatialBeamInput {
  const rotor = {
    position: zero,
    mass: 2,
    ...(mode ? { inertiaTensor: mode === 1 ? diag(0.5, 0.6, 0.8) : tensor } : { inertia: 0.5 }),
  };
  const support = { position: zero, mass: 1, inertia: 0.5, fixed: locked };
  return {
    nodes: [rotor, support],
    elements: [],
    bushings: [{ nodes: [0, 1], position: zero, stiffness: [1, 1, 1, 0, 0, 0] }],
    rotaryRule,
  };
}
function spin(s: SpatialBeam | SparseSpatialBeam) {
  return rotate(inverse(Array.from(s.rotation.slice(0, 4))), Array.from(s.velocity.slice(3, 6)));
}
it('reproduces free-spin and torque-pulse trajectories of ChNodeFEAxyzrot with diagonal and full inertia', () => {
  const rows = readFileSync(new URL('./fixtures/chrono-beam-rotors.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(15);
  for (const mode of [0, 1, 2]) {
    const set = rows.filter((r) => r[0] === mode),
      initial = set[0]!;
    expect(set.length).toBe(5);
    const m = (mode === 2 ? createSparseSpatialBeam : createSpatialBeam)(input(mode));
    m.rotation.set(initial.slice(7, 11));
    m.velocity.set(initial.slice(11, 14), 3);
    for (let j = 1; j <= 40; j++) {
      m.localTorque.set(initial[1] && j <= 20 ? [-0.8, 1.2, -1.4] : zero);
      if (m.type === 'spatial-beam') stepSpatialBeam(m, initial[2]!, settings);
      else stepSparseSpatialBeam(m, initial[2]!, settings);
      const r = set.find((x) => x[3] === j);
      if (!r) continue;
      close(m.rotation.slice(0, 4), r.slice(7, 11), 3e-11);
      close(m.velocity.slice(3, 6), r.slice(11, 14));
      close(spin(m), r.slice(14, 17));
      close(m.reaction, new Float64Array(12));
    }
  }
}, 30000);
it('recovers the exact discrete symmetric top recurrence and converges to the continuous precession rate with SDIRK2', () => {
  const setup = input(),
    inertiaTensor = diag(0.5, 0.5, 0.8);
  const options = {
    ...setup,
    nodes: [{ position: zero, mass: 2, inertiaTensor }, setup.nodes[1]!],
  };
  const q = mul(axis(X, 0.6), axis(Z, -0.24)),
    local = [1, 0.2, 1.8];
  const initial = () => {
    const m = createSpatialBeam(options);
    m.rotation.set(q);
    m.velocity.set(rotate(q, local), 3);
    return m;
  };
  const h = 0.04,
    w = (1.8 * 0.3) / 0.5;
  const m = initial();
  let x = 1,
    y = 0.2;
  for (let j = 1; j <= 5; j++) {
    stepSpatialBeam(m, h, settings);
    const a = h * w,
      d = 1 + a * a;
    [x, y] = [(x - a * y) / d, (y + a * x) / d];
    close(spin(m), [x, y, 1.8]);
  }
  const angle = w * 5 * h;
  const expected = [
    Math.cos(angle) - 0.2 * Math.sin(angle),
    Math.sin(angle) + 0.2 * Math.cos(angle),
    1.8,
  ];
  const error = (maxStep: number) => {
    const s = initial();
    stepAdaptive(s, h * 5, {
      method: 'sdirk2',
      initialStep: maxStep,
      maxStep,
      relativeTolerance: 0.1,
      rotationTolerance: 0.1,
      angularVelocityTolerance: 0.1,
    });
    return Math.hypot(...spin(s).map((v, i) => v - expected[i]!));
  };
  const coarse = error(0.1),
    fine = error(0.05);
  expect(coarse / fine).toBeGreaterThan(3.8);
  expect(fine).toBeLessThan(1e-5);
}, 30000);
it('preserves the original world momentum update and distinguishes angular discretization drift', () => {
  const data = input(2, 'world');
  const m = createSpatialBeam({ nodes: data.nodes, elements: [], bushings: data.bushings! }),
    s = createSpatialBeam(input());
  const seed = mul(axis(X, 0.7), axis(Z, -0.4));
  for (const r of [m, s]) {
    r.rotation.set(seed);
    r.velocity.set([1.8, -0.6, 3.7], 3);
  }
  const before = spatialBeamInertia(m, 0);
  for (const r of [m, s]) stepSpatialBeam(r, 0.04, { ...settings, steps: 4 });
  close(spatialBeamInertia(m, 0).spin, before.spin);
  expect(
    Math.hypot(...spatialBeamInertia(s, 0).spin.map((x, i) => x - before.spin[i]!))
  ).toBeGreaterThan(1e-5);
  expect(spatialBeamInertia(s, 0).kinetic).toBeLessThan(before.kinetic);
  expect(() => restoreSpatialBeam(m, spatialBeamCheckpoint(s))).toThrow(/Incompatible/);
  restoreSpatialBeam(createSpatialBeam(data), spatialBeamCheckpoint(m));
});
it('differentiates the body step including convection of the old rate, gyroscopic torque and mass damping', () => {
  const s = createSpatialBeam({ ...input(), damping: 0.25 });
  s.rotation.set(mul(axis(X, 0.5), axis(Y, -0.4)));
  s.velocity.set([0.2, -0.3, 0.4, 1, 2, -3]);
  const dt = 0.06,
    jac = Array.from({ length: 12 }, () => Array<number>(12).fill(0));
  const trial = bodyInertiaLaw(s)(s.rotation, s.velocity, dt, zero, s.displacement);
  const pose = mul(axis(Z, 0.13), axis(X, 0.27));
  const residual = (delta: number[], collect = false) => {
    const out = new Float64Array(12),
      q = s.rotation.slice(),
      motion = new Float64Array(12);
    const dr = delta.slice(3);
    const rel = mul(
      Math.hypot(...dr)
        ? axis(
            dr.map((x) => x / Math.hypot(...dr)),
            Math.hypot(...dr)
          )
        : [1, 0, 0, 0],
      pose
    );
    q.set(mul(rel, Array.from(s.rotation.slice(0, 4))));
    motion.set([...delta.slice(0, 3), ...rotationVector(rel)]);
    trial(q, motion, out, (i, j, a) => {
      if (collect) jac[i]![j]! += a;
    });
    return out;
  };
  residual([...zero, ...zero], true);
  for (let j = 0; j < 6; j++) {
    const delta = (h: number) => [...zero, ...zero].map((_, i) => (i === j ? h : 0));
    const p = residual(delta(1e-6)),
      n = residual(delta(-1e-6));
    for (let i = 0; i < 6; i++) expect((p[i]! - n[i]!) / 2e-6).toBeCloseTo(jac[i]![j]!, 5);
  }
});
it('transfers the convention and mixed beam inertia through restart, rejecting failed solves atomically', () => {
  const mat = {
    nodes: [0, 1],
    up: Y,
    young: 1000,
    shear: 400,
    density: 1.25,
    area: 0.8,
    iy: 0.001,
    iz: 0.002,
    torsion: 0.003,
    shearRigidity: [40, 24],
  };
  const options: SpatialBeamInput = {
    nodes: [
      { position: zero, fixed: locked },
      { position: X, mass: 1, inertiaTensor: tensor, localTorque: [0.2, -0.3, 0.5] },
    ],
    elements: [mat],
    rotaryRule: 'chrono-10',
  };
  const m = createSpatialBeam(options);
  m.velocity.set([2.4, -1.1, 0.8], 9);
  stepSpatialBeam(m, 0.02, settings);
  const checkpoint = spatialBeamCheckpoint(m);
  stepSpatialBeam(m, 0.02, settings);
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint } },
        format
      ),
      format
    );
    if (s.type !== 'sparse-spatial-beam') throw Error(s.type);
    stepSparseSpatialBeam(s, 0.02, settings);
    close(s.velocity, m.velocity);
    close(s.rotation, m.rotation);
    close(s.reaction, m.reaction, 1e-8);
    const before = spatialBeamCheckpoint(s);
    expect(() => stepSparseSpatialBeam(s, 0.1, { ...settings, maxIterations: 1 })).toThrow();
    expect(spatialBeamCheckpoint(s)).toEqual(before);
  }
  expect(() =>
    createSpatialBeam({ ...options, elements: [{ ...mat, massCenter: [0.1, 0] }] })
  ).toThrow(/centered/);
});
it('rejects asymmetric, indefinite or nonphysical nodal tensors including violations from products', () => {
  const data = input();
  for (const inertiaTensor of [
    diag(1, 1, 3),
    diag(0, 2, 2),
    diag(-1, 2, 2),
    [
      [1, 0.9, 0],
      [0.9, 1, 0],
      [0, 0, 1],
    ],
    [
      [1, 2, 0],
      [2, 1, 0],
      [0, 0, 1],
    ],
    [
      [0.1, 0.1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    [[1, 0, 0]],
  ]) {
    expect(() =>
      createSpatialBeam({
        ...data,
        nodes: [{ position: zero, mass: 1, inertiaTensor }, data.nodes[1]!],
      })
    ).toThrow();
  }
  const n = { position: zero, mass: 1, inertiaTensor: diag(1, 1, 2) };
  const m = createSpatialBeam({ ...data, nodes: [n, data.nodes[1]!] });
  expect(spatialBeamInertia(m, 0).matrix[5]![5]).toBe(2);
  expect(() =>
    createSpatialBeam({ ...data, nodes: [{ ...n, inertia: 1 }, data.nodes[1]!] })
  ).toThrow(/both/);
});
