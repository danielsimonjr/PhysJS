import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamResponse,
  spatialBeamRotation,
  spatialBeamSection,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  spatialBeamCheckpoint,
  type SpatialBeamElement,
  type SpatialBeamInput,
} from '../src/index';

const I = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const tol = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
function setup(
  n: number,
  L: number,
  y: number,
  z: number,
  corotation: SpatialBeamElement['corotation'] = 'chrono-10'
): SpatialBeamInput {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(L * i) / n, 0, 0],
      fixed: Array<boolean>(6).fill(!i),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      up: [0, 1, 0],
      young: 1000,
      shear: 400,
      area: 0.8,
      density: 1.25,
      torsion: 0.003,
      iy: 0.001,
      iz: 0.002,
      shearRigidity: [y, z],
      corotation,
    })),
    rotaryRule: 'chrono-10',
  };
}
function fixture(key: string) {
  return readFileSync(
    new URL('./fixtures/chrono-timoshenko-' + key + '.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
}
function close(x: ArrayLike<number>, y: ArrayLike<number>, bound = 1e-10) {
  expect(x.length).toBe(y.length);
  expect(Math.hypot(...Array.from(x, (v, i) => v - y[i]!))).toBeLessThan(bound);
}
function posed(row: number[], mode?: SpatialBeamElement['corotation']) {
  const s = createSpatialBeam(setup(1, row[0]!, row[1]!, row[2]!, mode));
  s.displacement.set(row.slice(4, 7));
  s.displacement.set(
    row.slice(11, 14).map((v, i) => v - s.rest[3 + i]!),
    3
  );
  s.rotation.set(row.slice(7, 11));
  s.rotation.set(row.slice(14, 18), 4);
  return s;
}
const imposed = fixture('imposed');
const mixed = fixture('mixed');
it('reproduces Chrono 10 imposed section frames, logarithms and all world end wrenches', () => {
  expect(imposed).toHaveLength(12);
  for (const r of imposed) {
    const s = posed(r),
      p = spatialBeamResponse(s).elements[0]!;
    close(
      p.axes.flat(),
      I.flatMap((a) => rotate(r.slice(18, 22), a)),
      1e-13
    );
    close(p.localRotations.flat(), [...r.slice(25, 28), ...r.slice(31, 34)], 1e-13);
    close(p.endActions, r.slice(34), 2e-12);
    const b = spatialBeamSection(s, 0, 1);
    close(
      [...b.force, ...b.moment],
      [6, 9].flatMap((j) =>
        p.axes.map((a) => a.reduce((t, x, k) => t + x * p.endActions[k + j]!, 0))
      )
    );
  }
});

it('keeps a work-conjugate default while preserving the measured reference-length moment arm on request', () => {
  const r = imposed.at(-1)!;
  for (const mode of ['energy', 'chrono-10'] as const) {
    const s = posed(r, mode);
    const { endActions: w, length, axes } = spatialBeamResponse(s).elements[0]!;
    const cross = I.map((_, i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      return axes[0]![j]! * w[6 + k]! - axes[0]![k]! * w[6 + j]!;
    });
    close(
      w.slice(0, 3),
      w.slice(6, 9).map((v) => -v)
    );
    const net = cross.map((v, i) => length * v + w[i + 3]! + w[i + 9]!);
    close(
      net,
      cross.map((v) => (mode === 'energy' ? 0 : v * (length - r[0]!)))
    );
    if (mode === 'chrono-10') expect(Math.hypot(...net)).toBeGreaterThan(0.01);
  }
});
it('differentiates the moving frame, force directions and local rotations in each of 12 world columns', () => {
  const s = posed(imposed[3]!);
  const { tangent } = spatialBeamResponse(s);
  for (let i = 0; i < 12; i++) {
    const at = (h: number) => {
      const u = s.displacement.slice(),
        q = s.rotation.slice(),
        k = i % 6,
        node = Math.floor(i / 6);
      if (k < 3) u[3 * node + k]! += h;
      else q.set(mul(axis(I[k - 3]!, h), Array.from(q.slice(4 * node, 4 * node + 4))), 4 * node);
      return spatialBeamResponse(s, u, q).internal;
    };
    const h = 2e-6,
      plus = at(h),
      minus = at(-h);
    close(
      tangent.map((row) => row[i]!),
      plus.map((x, j) => (x - minus[j]!) / (2 * h)),
      2e-7
    );
  }
});

it('carries a rigid transformation exactly and rejects ambiguous mean directors', () => {
  const s = createSpatialBeam(setup(1, 1, 8, 12));
  const q = mul(axis(I[1]!, 1.2), axis(I[2]!, 2.7));
  s.rotation.set([...q, ...q]);
  const p = [0.2, 0.1, -0.3];
  s.displacement.set([...p, ...rotate(q, I[0]!).map((v, i) => v + p[i]! - s.rest[3 + i]!)]);
  close(spatialBeamResponse(s).internal, new Float64Array(12), 1e-12);
  s.rotation.set(mul(q, axis(I[0]!, Math.PI)), 4);
  expect(() => spatialBeamResponse(s)).toThrow(/Ambiguous/);
});

it('solves strong coupled loads, reversal and release on the two measured shear sections', () => {
  const controls = mixed.filter((r) => !r[4]);
  expect(controls).toHaveLength(6);
  for (const n of [1, 2]) {
    const rows = controls.filter((r) => r[0] === n);
    const opts = setup(n, 1, rows[0]![1]!, rows[0]![2]!);
    const s = n === 1 ? createSpatialBeam(opts) : createSparseSpatialBeam(opts);
    const options = { ...tol, steps: 4, maxIterations: 120 };
    for (const r of rows) {
      s.load.set(r.slice(6, 9), 6 * n);
      s.localTorque.set(r.slice(9, 12), 3 * n);
      const rep =
        s.type === 'spatial-beam'
          ? solveSpatialBeam(s, options)
          : solveSparseSpatialBeam(s, options);
      expect(rep.residual).toBeLessThan(2e-10);
      close(s.displacement.slice(-3), r.slice(12, 15));
      close(spatialBeamRotation(s, n), r.slice(15, 18));
      close(
        s.reaction.slice(0, 3),
        r.slice(6, 9).map((x) => -x),
        5e-10
      );
    }
  }
}, 30000);
it('replays a mixed pulse with body inertia and restores the same state into JSON and YAML sparse models', () => {
  const opts = setup(2, 1, 8, 12),
    s = createSpatialBeam(opts);
  const rows = mixed.filter((r) => !!r[4]);
  expect(rows).toHaveLength(3);
  for (const r of rows) {
    s.load.set(r.slice(6, 9), 12);
    s.localTorque.set(r.slice(9, 12), 6);
    const steps = r[5]! - Math.round(s.time / r[4]!);
    stepSpatialBeam(s, r[4]! * steps, { ...tol, steps });
    close(s.displacement.slice(-3), r.slice(12, 15), 1e-11);
    close(spatialBeamRotation(s, 2), r.slice(15, 18), 2e-10);
    close(s.velocity.slice(-3), r.slice(21), 2e-8);
  }
  const checkpoint = spatialBeamCheckpoint(s);
  expect(() => createSpatialBeam({ ...setup(2, 1, 8, 12, 'energy'), checkpoint })).toThrow(
    /Incompatible/
  );
  stepSpatialBeam(s, 0.001, tol);
  for (const fmt of ['json', 'yaml'] as const) {
    const text = serializeContinuum(
      { version: 1, type: 'sparse-spatial-beam', options: { ...opts, checkpoint } },
      fmt
    );
    const t = loadContinuum(text, fmt);
    if (t.type !== 'sparse-spatial-beam') throw new Error('Incorrect type');
    stepSparseSpatialBeam(t, 0.001, tol);
    close(t.velocity, s.velocity);
    close(t.rotation, s.rotation);
    close(t.reaction, s.reaction, 1e-9);
    const before = spatialBeamCheckpoint(t);
    expect(() => stepAdaptive(t, 0.004, { maxStep: 0.001, maxAttempts: 1 })).toThrow();
    expect(spatialBeamCheckpoint(t)).toEqual(before);
  }
});
it('guards unsupported material combinations and retains the previous checkpoint format by default', () => {
  const base = setup(1, 1, 8, 12, 'energy'),
    e = base.elements[0] as SpatialBeamElement;
  const { corotation, ...old } = e;
  expect(corotation).toBe('energy');
  const a = createSpatialBeam(base),
    b = createSpatialBeam({ ...base, elements: [old] });
  expect(spatialBeamCheckpoint(a)).toEqual(spatialBeamCheckpoint(b));
  for (const patch of [
    { corotation: null },
    { corotation: 'other' },
    { cosserat: {} },
    { endSection: {} },
    { shearRigidity: undefined },
  ]) {
    expect(() =>
      createSpatialBeam({ ...base, elements: [{ ...e, ...patch } as SpatialBeamElement] })
    ).toThrow(/corotation/);
  }
});
