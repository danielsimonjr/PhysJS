import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
  quaternionMultiply as times,
} from '@danielsimonjr/mathts-functions';
import {
  createShell,
  createSpatialShell,
  loadContinuum,
  serializeContinuum,
  solveSpatialShell,
  spatialShellPressure,
  spatialShellResponse,
  spatialShellRotation,
  stepSpatialShell,
  type SpatialShellOptions,
  type SpatialShell,
} from '../src/continuum';

const clamp = [true, true, true, true, true, true];
const isotropic = { young: 60000, poisson: 0, thickness: 0.1, density: 1 };
const ply = (young: number) => ({
  thickness: 0.05,
  density: 1,
  young1: young,
  young2: young,
  poisson12: 0,
  shear12: young / 2,
  shear13: young / 2,
  shear23: young / 2,
});
const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));

function strip(n: number, force = 0, moment = 0): SpatialShellOptions {
  return {
    nodes: Array.from({ length: 2 * (n + 1) }, (_, i) => ({
      position: [Math.floor(i / 2) / n, i % 2 ? 0.1 : -0.1, 0],
      fixed: new Array<boolean>(6).fill(i < 2),
      load: [0, 0, i >= 2 * n ? force / 2 : 0, 0, 0, 0],
      localTorque: [0, i >= 2 * n ? moment / 2 : 0, 0],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      ...isotropic,
      nodes: [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1],
    })),
  };
}

const skew = {
  nodes: [
    { position: [0, 0, 0] },
    { position: [1, 0, 0] },
    { position: [0.9, 1.1, 0] },
    { position: [-0.3, 0.85, 0] },
  ],
  elements: [
    {
      nodes: [0, 1, 2, 3],
      layers: [ply(60000), { ...ply(40000), young1: 80000, poisson12: 0.15, angle: 0.4 }],
    },
  ],
};

function transform(s: SpatialShell, q: number[], translation: number[]) {
  for (let i = 0; i < s.rest.length; i += 3) {
    const r = (i / 3) * 4;
    const x = Array.from(s.rest.slice(i, i + 3), (v, k) => v + s.displacement[i + k]!);
    s.displacement.set(
      rotate(q, x).map((v, k) => v + translation[k]! - s.rest[i + k]!),
      i
    );
    s.rotation.set(times(q, Array.from(s.rotation.slice(r, r + 4))), r);
  }
}

function tilted() {
  const s = createSpatialShell(skew);
  s.displacement.set([0.01, -0.01, 0.03, 0.04, 0.01, 0.02, 0.03, -0.02, 0.13, -0.05, 0.02, 0.07]);
  s.rotation.set(axis([0, 0.6, 0.8], 0.3), 0);
  s.rotation.set(axis([1, 0, 0], -0.25), 4);
  s.rotation.set(axis([0, 1, 0], 0.18), 8);
  s.rotation.set(axis([0, 0, 1], -0.23), 12);
  return s;
}

describe('finite-rotation director shells', () => {
  it('recovers the linear MITC4 tangent of a skew unsymmetric laminate at rest', () => {
    const linear = createShell(skew);
    const state = spatialShellResponse(createSpatialShell(skew));
    expect(Math.hypot(...state.internal)).toBeLessThan(1e-10);
    for (const [i, row] of linear.stiffness.entries())
      expect(norm(row, state.tangent[i]!)).toBeLessThan(1e-10);
  });

  it('preserves energy, strains and physical actions under large superposed rigid motion', () => {
    const q = axis([0, 0.6, 0.8], 2.8),
      t = [0.1, -0.4, 3];
    for (const s of [createSpatialShell(skew), tilted()]) {
      const before = spatialShellResponse(s);
      transform(s, q, t);
      const after = spatialShellResponse(s);
      expect(after.elastic).toBeCloseTo(before.elastic, 10);
      for (const key of ['strain', 'curvature', 'transverseStrain'] as const)
        expect(norm(before.elements[0]![key], after.elements[0]![key])).toBeLessThan(1e-11);
      for (let i = 0; i < 24; i += 3)
        expect(
          norm(
            rotate(q, Array.from(before.internal.slice(i, i + 3))),
            after.internal.slice(i, i + 3)
          )
        ).toBeLessThan(1e-10);
    }
  });

  it('differentiates all 24 elastic actions on a deformed laminate with spatial increments', () => {
    const s = tilted();
    const state = spatialShellResponse(s);
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(i / 6),
        k = i % 6,
        h = 1e-6;
      const probe = (dx: number) => {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        if (k < 3) u[3 * a + k]! += dx;
        else
          q.set(
            times(
              axis(
                [3, 4, 5].map((j) => Number(k === j)),
                dx
              ),
              Array.from(q.slice(4 * a, 4 * a + 4))
            ),
            4 * a
          );
        return spatialShellResponse(s, u, q);
      };
      const plus = probe(h),
        minus = probe(-h);
      expect((plus.elastic - minus.elastic) / (2 * h)).toBeCloseTo(state.internal[i]!, 5);
      for (let j = 0; j < 24; j++)
        expect((plus.internal[j]! - minus.internal[j]!) / (2 * h)).toBeCloseTo(
          state.tangent[j]![i]!,
          5
        );
    }
  });

  it('predicts the exact Green membrane strain, coupling moments and through-ply stress jump', () => {
    const s = createSpatialShell({
      nodes: strip(1).nodes.map((node, i) => ({
        ...node,
        fixed: clamp,
        prescribed: [i < 2 ? 0 : 0.1, 0, 0, 0, 0, 0],
      })),
      elements: [{ nodes: [0, 2, 3, 1], layers: [ply(80000), ply(40000)] }],
    });
    solveSpatialShell(s, { steps: 3 });
    const state = spatialShellResponse(s);
    const e = state.elements[0]!;
    const strain = 0.5 * (1.1 ** 2 - 1);
    expect(norm(e.strain, [strain, 0, 0])).toBeLessThan(1e-13);
    expect(e.membrane[0]!).toBeCloseTo(6000 * strain, 10);
    expect(e.moment[0]!).toBeCloseTo(-50 * strain, 10);
    expect(e.layers[0]!.top.stress[0]!).toBeCloseTo(80000 * strain, 8);
    expect(e.layers[1]!.bottom.stress[0]!).toBeCloseTo(40000 * strain, 8);
    expect(state.elastic).toBeCloseTo(0.5 * 0.2 * 6000 * strain ** 2, 11);
    expect(s.reaction[12]! + s.reaction[18]!).toBeCloseTo(0.2 * 1.1 * 6000 * strain, 10);
  });

  it('balances a nonlinear membrane extension with the imposed nodal tension', () => {
    const s = createSpatialShell(strip(1));
    s.load[12] = s.load[18] = 6;
    solveSpatialShell(s, { steps: 4 });
    const stretch = 1 + s.displacement[9]!;
    expect(600 * stretch * (stretch * stretch - 1)).toBeCloseTo(12, 9);
    expect(s.reaction[0]! + s.reaction[6]!).toBeCloseTo(-12, 9);
  });

  it('meets the discrete circular-bending equations and converges towards the native cylinder', () => {
    // ChElementShellReissner4 upper tip (x displacement, z displacement, rotation y).
    const cases = [
      [2, -0.140761223190648, -0.4693956357354385, 0.9999478482664529],
      [4, -0.15413202929129188, -0.4620997085397511, 0.9999997745133454],
      [8, -0.15743244864626227, -0.460296783137512, 0.9999999975775],
      [16, -0.15825504197738527, -0.45984736504560136, 0.9999999993509489],
    ] as const;
    let dp = 0.028,
      dr = 0.05;
    for (const [n, x, z, theta] of cases) {
      const s = createSpatialShell(strip(n, 0, 1));
      expect(solveSpatialShell(s, { steps: 4 }).residual).toBeLessThan(1e-8);
      const tip = spatialShellRotation(s, 2 * n + 1)[1]!;
      const delta = tip / n;
      const q = 2 * n * Math.sin(delta / 2);
      const lambda2 = 1 - (2 * q * q) / 1200;
      expect(lambda2 * n * Math.sin(delta)).toBeCloseTo(1, 7);
      const section = spatialShellResponse(s).elements[0]!;
      expect(section.curvature[0]!).toBeCloseTo(Math.sqrt(lambda2) * q, 7);
      expect(section.strain[0]!).toBeCloseTo((-q * q) / 1200, 8);
      expect(Math.hypot(...section.transverseStrain)).toBeLessThan(1e-9);
      expect(s.reaction[4]! + s.reaction[10]!).toBeCloseTo(-1, 8);
      const positionError = norm(s.displacement.slice(-3), [x, 0, z]),
        rotationError = Math.abs(tip - theta);
      expect(positionError).toBeLessThan(dp);
      expect(rotationError).toBeLessThan(dr);
      dp = positionError;
      dr = rotationError;
    }
    expect(dp).toBeLessThan(0.00161);
    expect(dr).toBeLessThan(0.00234);
  });

  it('matches the measured transverse tip displacement and balances force and moment on the deformed span', () => {
    const s = createSpatialShell(strip(16, 1));
    solveSpatialShell(s, { steps: 4 });
    expect(
      norm(
        s.displacement.slice(-3),
        [-0.05656547213912788, -1.5848278245300662e-10, 0.3032894539781466]
      )
    ).toBeLessThan(0.000363);
    expect(Math.abs(spatialShellRotation(s, 33)[1]! + 0.4613050800581799)).toBeLessThan(0.00016);
    expect(s.reaction[2]! + s.reaction[8]!).toBeCloseTo(-1, 8);
    expect(s.reaction[4]! + s.reaction[10]!).toBeCloseTo(1 + s.displacement.at(-3)!, 8);
  });

  it('integrates follower pressure on the actual tilted and stretched surface', () => {
    const s = createSpatialShell(strip(1));
    s.pressure[0] = 10;
    s.displacement[6] = s.displacement[9] = 0.2;
    const q = axis([0, 0.6, 0.8], 2);
    transform(s, q, [2, -0.3, 4]);
    const pressure = spatialShellPressure(s);
    for (let i = 0; i < 24; i += 6) {
      expect(norm(pressure.slice(i, i + 3), rotate(q, [0, 0, 0.6]))).toBeLessThan(1e-12);
      expect(pressure.slice(i + 3, i + 6)).toEqual(new Float64Array(3));
    }
  });

  it('loads an asymmetric laminate with follower pressure and releases it in version 1 scenarios', () => {
    const text = readFileSync(
      new URL('../../examples/spatial-shell.yaml', import.meta.url),
      'utf8'
    );
    const s = loadContinuum(text, 'yaml');
    if (s.type !== 'spatial-shell') throw Error();
    const json = serializeContinuum({ version: 1, type: 'spatial-shell', options: strip(1) });
    expect(loadContinuum(json).type).toBe('spatial-shell');
    solveSpatialShell(s, { steps: 4 });
    const pressure = spatialShellPressure(s);
    const before = spatialShellResponse(s);
    expect(s.displacement.at(-1)!).toBeCloseTo(0.3097501692, 8);
    expect(Math.abs(s.reaction[0]! + s.reaction[6]!)).toBeGreaterThan(0.6);
    for (let i = 0; i < pressure.length; i++)
      expect(before.internal[i]!).toBeCloseTo(pressure[i]! + s.reaction[i]!, 8);
    s.pressure.fill(0);
    stepSpatialShell(s, 0.01, { steps: 20 });
    const after = spatialShellResponse(s);
    expect(after.kinetic).toBeGreaterThan(0);
    expect(after.elastic + after.kinetic).toBeLessThan(before.elastic);
    expect(s.displacement.at(-1)!).toBeCloseTo(0.3046376394, 8);
    expect(s.time).toBe(0.01);
  });

  it('solves the backward Euler axial recurrence and compares transverse motion with PyChrono', () => {
    const s = createSpatialShell(strip(1));
    s.load[12] = s.load[18] = 6;
    const h = 0.001;
    let x = 0,
      v = 0;
    for (let i = 0; i < 10; i++) {
      stepSpatialShell(s, h);
      const next = s.displacement.at(-3)!,
        u = (next - x) / h;
      const l = 1 + next;
      expect((0.01 * (u - v)) / h + 600 * l * (l * l - 1)).toBeCloseTo(12, 7);
      x = next;
      v = u;
    }
    expect(Math.abs(x - 0.015568764367019705)).toBeLessThan(0.000406);
    const t = createSpatialShell(strip(4, 1));
    stepSpatialShell(t, 0.01, { steps: 10 });
    expect(Math.abs(t.displacement.at(-1)! - 0.016261702761808876)).toBeLessThan(0.00016);
    expect(Math.abs(spatialShellRotation(t, 9)[1]! + 0.05383871573741791)).toBeLessThan(0.0006);
  });

  it('rolls back pressure and support history along with the pose on failed Newton solves', () => {
    const s = createSpatialShell(strip(2));
    s.pressure.fill(1);
    solveSpatialShell(s);
    s.pressure.fill(10);
    s.prescribed[2] = 0.1;
    const before = structuredClone(s);
    expect(() => solveSpatialShell(s, { steps: 2, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
    expect(() => stepSpatialShell(s, 0.01, { steps: 2, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
    expect(() => stepSpatialShell(s, 0)).toThrow();
    expect(() => spatialShellResponse(s, s.displacement, s.rotation, 1.1)).toThrow();
    expect(() =>
      createSpatialShell({ ...strip(1), elements: [{ ...isotropic, nodes: [0, 2, 1, 3] }] })
    ).toThrow();
    s.displacement[6] = -1;
    expect(() => spatialShellResponse(s)).toThrow();
    s.displacement.set(before.displacement);
    s.rotation.set(axis([0, 1, 0], Math.PI), 0);
    expect(() => spatialShellResponse(s)).toThrow();
    s.pressure[1] = NaN;
    expect(() => solveSpatialShell(s)).toThrow();
  });
});
