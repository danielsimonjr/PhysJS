import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
  quaternionMultiply as mul,
  quaternionLog,
  quaternionConjugate as conj,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamDamping,
  spatialBeamCheckpoint,
  spatialBeamInertia,
  spatialBeamMass,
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
  type SpatialBeam,
  type FpmSpatialElement,
  type SpatialBeamInput,
} from '../src/index';
import { beamInertiaLaw } from '../src/continuum/spline-inertia';
import { model, damped, section, read } from './fixtures/fpm-model';

const rules = ['objective', 'chrono-10'] as const;
function input(velocityRule: (typeof rules)[number], n = 1): SpatialBeamInput {
  const o = damped(n);
  return {
    nodes: o.nodes,
    elements: o.elements.map((e) => ({ ...e, massRule: 'consistent', velocityRule })),
  };
}
const dot = (a: number[], b: ArrayLike<number>) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const cross = (a: number[], b: number[]) =>
  [0, 1, 2].map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const plus = (a: number[], b: number[]) => a.map((x, i) => x + b[i]!);
const max = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 2e-11) => {
  expect(a.length).toBe(b.length);
  expect(max(a, b)).toBeLessThan(tol);
};
function pose(m: SpatialBeam, row: number[]) {
  m.rotation.set(row.slice(5, 13));
  m.displacement.set(row.slice(2, 5), 3);
  m.displacement[3]! -= 1;
}
const exact = { absoluteTolerance: 1e-11, relativeTolerance: 1e-10 };

it('replays both rigidly rotated and bent Chrono FPM mass and viscous matrices in world coordinates', () => {
  const data = read('spatial-operators');
  expect(data).toHaveLength(2);
  for (const rule of rules)
    for (const row of data) {
      const m = createSpatialBeam(input(rule));
      pose(m, row);
      const M = spatialBeamMass(m).matrix.flat(),
        R = spatialBeamDamping(m).velocityTangent.flat();
      const nativeMass = row.slice(13, 157),
        nativeDamping = row.slice(157);
      if (rule === 'chrono-10' || row[1] === 1) {
        close(M, nativeMass);
        close(R, nativeDamping);
      } else {
        expect(max(M, nativeMass)).toBeGreaterThan(1e-3);
        expect(max(R, nativeDamping)).toBeGreaterThan(1e-5);
      }
    }
});

it('reconstructs the rigid-body kinetic energy and gravity moment of a deformed eccentric member', () => {
  const g = [0.7, -1.6, 2.1],
    v = [0.13, 0.04, -0.19],
    w = [-0.5, 0.37, 0.62];
  for (const rule of rules) {
    const m = createSpatialBeam(input(rule));
    pose(m, read('spatial-operators')[1]!);
    const A = [0, 0, 0],
      B = Array.from(m.displacement.slice(3));
    B[0]! += 1;
    m.velocity.set([...v, ...w, ...plus(v, cross(w, B)), ...w]);
    const damping = spatialBeamDamping(m);
    if (rule === 'chrono-10') {
      expect(damping.power).toBeGreaterThan(1e-7);
      continue;
    }
    close(damping.internal, Array(12).fill(0), 1e-14);
    expect(Math.abs(damping.power)).toBeLessThan(1e-24);
    const response = spatialBeamResponse(m),
      mass = spatialBeamMass(m, g);
    const frame = response.elements[0]!.axes;
    let energy = 0;
    const moment = [0, 0, 0];
    for (const { t, weight } of damping.stations) {
      const cut = spatialBeamSection(m, 0, t),
        theta = Math.hypot(...cut.rotation);
      const q = axis(
        cut.rotation.map((x) => x / theta),
        theta
      );
      const axes = [0, 1, 2].map((i) => {
        const d = rotate(
          q,
          [0, 1, 2].map((k) => Number(k === i))
        );
        return [0, 1, 2].map((j) => d.reduce((s, x, k) => s + x * frame[k]![j]!, 0));
      });
      const velocity = plus(v, cross(w, cut.position));
      const u = [...axes.map((r) => dot(r, velocity)), ...axes.map((r) => dot(r, w))];
      const M = section(t).massMatrix;
      energy +=
        0.5 *
        weight *
        dot(
          u,
          M.map((r) => dot(r, u))
        );
      const mu = M[0]![0]!,
        y = -M[0]![5]! / mu,
        z = M[0]![4]! / mu;
      const center = cut.position.map((x, i) => x + y * axes[1]![i]! + z * axes[2]![i]!);
      for (const [i, x] of cross(center, g).entries()) moment[i]! += weight * mu * x;
    }
    expect(response.kinetic).toBeCloseTo(energy, 12);
    expect(mass.kinetic).toBeCloseTo(energy, 12);
    const gravity = Array.from(mass.gravity);
    const momentAt = (i: number, r: number[]) =>
      plus(gravity.slice(i + 3, i + 6), cross(r, gravity.slice(i, i + 3)));
    close(plus(momentAt(0, A), momentAt(6, B)), moment);
    close(
      plus(gravity.slice(0, 3), gravity.slice(6, 9)),
      g.map((x) => 0.775 * x)
    );
    close(
      mass.momentum,
      mass.matrix.map((r) => dot(r, m.velocity))
    );
    expect(() => spatialBeamInertia(m, 0)).toThrow(/spatialBeamMass/);
  }
});

it('linearizes translational and rotational inertia, gravity and objective or transported damping at both moving ends', () => {
  const g = [0.4, -0.3, 0.23];
  for (const rule of rules) {
    const m = createSpatialBeam({ ...input(rule), damping: 0.27 });
    pose(m, read('spatial-operators')[0]!);
    m.displacement.set([0.02, -0.01, 0.04]);
    m.velocity.set(Array.from({ length: 12 }, (_, i) => 0.3 * Math.cos(0.8 * (i + 1))));
    const base = m.displacement.slice(),
      q0 = m.rotation.slice();
    pose(m, read('spatial-operators')[1]!);
    const q = m.rotation.slice(),
      u = m.displacement.slice(),
      v = m.velocity.slice();
    const d = spatialBeamDamping(m);
    const dt = 0.04,
      project = beamInertiaLaw(m, new Map())(q0, v, dt, g, base);
    for (const k of [1, 2, 3]) {
      const p = Array.from({ length: 12 }, (_, j) => Math.cos(0.43 * (j + 1) * k));
      function trial(h: number) {
        const r = q.slice(),
          y = u.slice(),
          rate = v.map((x, i) => x + h * p[i]!);
        const delta = new Float64Array(12);
        for (const node of [0, 1]) {
          const w = p.slice(6 * node + 3, 6 * node + 6),
            n = Math.hypot(...w);
          const b = Array.from(q.slice(4 * node, 4 * node + 4)),
            a = Array.from(q0.slice(4 * node, 4 * node + 4));
          const rot = mul(
            axis(
              w.map((x) => x / n),
              h * n
            ),
            b
          );
          r.set(rot, 4 * node);
          delta.set(
            quaternionLog(mul(rot, conj(a)))
              .slice(1)
              .map((x) => 2 * x),
            6 * node + 3
          );
          for (let j = 0; j < 3; j++) {
            const i = 3 * node + j;
            y[i]! += h * p[6 * node + j]!;
            delta[6 * node + j] = y[i]! - base[i]!;
          }
        }
        const force = new Float64Array(12),
          action = new Float64Array(12);
        project(
          r,
          delta,
          force,
          (i, j, x) => {
            action[i]! += x * p[j]!;
          },
          y
        );
        return { force, action, damping: spatialBeamDamping(m, y, r, rate).internal };
      }
      const h = 2e-6,
        a = trial(-h),
        b = trial(h),
        mid = trial(0);
      close(
        mid.action,
        b.force.map((x, i) => (x - a.force[i]!) / (2 * h)),
        2e-7
      );
      close(
        d.configurationTangent.map((r, i) => dot(r, p) + dot(d.velocityTangent[i]!, p)),
        b.damping.map((x, i) => (x - a.damping[i]!) / (2 * h)),
        5e-9
      );
    }
  }
}, 30000);

it('tracks a Chrono corotating impulse and release as load amplitude decreases', () => {
  const rows = read('spatial-motion');
  expect(rows).toHaveLength(8);
  for (const rule of rules) {
    const errors = [];
    for (const scale of [0.001, 1]) {
      const m = createSpatialBeam(input(rule));
      let previous = 0,
        peak = 0;
      for (const row of rows.filter((r) => r[2] === scale)) {
        m.load.set(row.slice(5, 8), 6);
        for (let i = previous; i < row[4]!; i++) stepSpatialBeam(m, row[3]!, exact);
        previous = row[4]!;
        const translation = max(m.displacement.slice(3), row.slice(8, 11));
        const rotation = max(spatialBeamRotation(m, 1), row.slice(11, 14));
        const velocity = max(m.velocity.slice(6, 9), row.slice(14, 17));
        const spin = max(m.velocity.slice(9), row.slice(17));
        const square = scale ** 2;
        expect(translation).toBeLessThan(8e-5 * square);
        expect(rotation).toBeLessThan(0.001 * square);
        expect(velocity).toBeLessThan(0.003 * square);
        expect(spin).toBeLessThan(0.055 * square);
        peak = Math.max(peak, rotation);
      }
      errors.push(peak);
    }
    expect(errors[0]!).toBeLessThan(2e-6 * errors[1]!);
  }
}, 30000);

it('handles mixed line and nodal masses, sparse stepping, checkpoints, adaptive restart and rollback', () => {
  const base = input('objective');
  const options = {
    ...base,
    nodes: [...base.nodes, { position: [1.4, 0, 0], mass: 0.08 }],
    elements: [...base.elements, { ...model().elements[0]!, nodes: [1, 2] }],
    gravity: [0, -0.07, 0],
  };
  const dense = createSpatialBeam(options),
    sparse = createSparseSpatialBeam(options);
  solveSpatialBeam(dense, exact);
  solveSparseSpatialBeam(sparse, exact);
  close(dense.displacement, sparse.displacement, 1e-9);
  for (const m of [dense, sparse]) m.load.set([0.1, -0.12, 0.06], 12);
  const mass = spatialBeamMass(dense).matrix;
  const flat = spatialBeamMass(sparse).matrix;
  for (const v of [dense.load, Float64Array.from({ length: 18 }, (_, i) => Math.sin(0.7 * i))])
    close(
      flat.matvec(Array.from(v)),
      mass.map((r) => dot(r, v))
    );
  const before = spatialBeamCheckpoint(sparse);
  expect(() => stepSparseSpatialBeam(sparse, 0.08, { maxIterations: 1 })).toThrow();
  expect(spatialBeamCheckpoint(sparse)).toEqual(before);
  stepSpatialBeam(dense, 0.002, exact);
  stepSparseSpatialBeam(sparse, 0.002, exact);
  close(dense.velocity, sparse.velocity, 1e-8);
  close(dense.reaction, sparse.reaction, 1e-8);
  const saved = spatialBeamCheckpoint(dense);
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint: saved } },
        format
      ),
      format
    );
    if (loaded.type !== 'sparse-spatial-beam') throw Error(loaded.type);
    expect(spatialBeamCheckpoint(loaded)).toEqual(saved);
    stepAdaptive(loaded, 0.00001, { relativeTolerance: 0.1 });
    expect(loaded.time).toBeCloseTo(0.00201, 12);
  }
  const incompatible = {
    ...options,
    elements: [...input('chrono-10').elements, options.elements[1]!],
    checkpoint: saved,
  };
  expect(() => createSpatialBeam(incompatible)).toThrow(/checkpoint/);
}, 30000);

it('rejects unknown transport, incompatible inertia and misplaced damping fields', () => {
  const good = model();
  for (const bad of [
    { massRule: 'full' },
    { velocityRule: 'native' },
    { velocityRule: 'chrono-10' },
    { dampingFactors: [1, 2] },
    { endDampingFactors: [1, 2, 3, -1, 2, 0] },
    { endSection: { massRule: 'consistent' } },
  ])
    expect(() =>
      createSpatialBeam({
        ...good,
        elements: [{ ...good.elements[0]!, ...bad } as FpmSpatialElement],
      })
    ).toThrow();
});
