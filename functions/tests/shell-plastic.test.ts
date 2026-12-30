import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as times,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createShell,
  createSpatialShell,
  createSparseSpatialShell,
  solveSpatialShell,
  solveSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SparseSpatialShell,
  type ShellPlasticity,
  type SpatialShellOptions,
} from '../src/continuum';

const locked = [true, true, true, true, true, true];
const nodes = [
  [-0.1, -0.1, 0],
  [0.1, -0.1, 0],
  [0.1, 0.1, 0],
  [-0.1, 0.1, 0],
].map((position) => ({ position, fixed: locked }));
const ids = [0, 1, 2, 3];
const plasticity = { yieldStress: 40, hardening: 100 };
const homogeneous = (law: ShellPlasticity = plasticity) => ({
  nodes,
  elements: [
    { nodes: ids, young: 1000, density: 1, poisson: 0.25, thickness: 0.1, plasticity: law },
  ],
});
const layer = (young: number, thickness: number) => ({
  thickness,
  density: 1,
  young1: young,
  young2: young,
  poisson12: 0.25,
  shear12: young / 2.5,
  shear13: young / 2.5,
  shear23: young / 2.5,
});
const laminate = {
  nodes,
  elements: [
    {
      nodes: ids,
      layers: [
        { ...layer(1000, 0.04), plasticity },
        { ...layer(1600, 0.06), plasticity: { yieldStress: 70, hardening: 180 } },
      ],
    },
  ],
};
const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));

type Model = SpatialShell | SparseSpatialShell;
const solve = (s: Model, steps = 1) =>
  s.type === 'spatial-shell'
    ? solveSpatialShell(s, { steps })
    : solveSparseSpatialShell(s, { steps });
const response = (s: Model) =>
  s.type === 'spatial-shell' ? spatialShellResponse(s) : sparseSpatialShellResponse(s);
// An affine in-plane stretch and an affine in-plane director field prescribe
// uniform Green strains and curvatures at all five stored stations.
function prescribe(s: Model, ex: number, ey: number, kx = 0, ky = 0) {
  const fx = Math.sqrt(1 + 2 * ex),
    fy = Math.sqrt(1 + 2 * ey);
  for (let a = 0; a < 4; a++) {
    const x = s.rest[3 * a]!,
      y = s.rest[3 * a + 1]!;
    const u = (kx * x) / fx,
      v = (ky * y) / fy;
    const sine = Math.hypot(u, v),
      scale = sine ? Math.asin(sine) / sine : 1;
    s.prescribed.set([(fx - 1) * x, (fy - 1) * y, 0, -v * scale, u * scale, 0], 6 * a);
  }
}

describe('through-depth plasticity of rotating shell sections', () => {
  it('integrates native Chrono 10 plane-stress J2 material measurements over two bonded plies', () => {
    const rows = readFileSync(new URL('./fixtures/chrono-ply.csv', import.meta.url), 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .map((line) => line.split(',').map(Number));
    expect(rows.length).toBe(288);
    let stressError = 0,
      forceError = 0,
      momentError = 0,
      thicknessError = 0;
    for (const mode of [0, 1])
      for (const model of [createSpatialShell(laminate), createSparseSpatialShell(laminate)]) {
        let loss = 0;
        for (let step = 0; step < 8; step++) {
          const path = rows.filter((row) => row[0] === mode && row[3] === step);
          const data = path[0]!;
          prescribe(model, data[4]!, data[6]!, data[5]!, data[7]!);
          solve(model);
          const state = response(model),
            panel = state.elements[0]!;
          expect(state.plasticDissipation).toBeGreaterThanOrEqual(loss - 1e-12);
          loss = state.plasticDissipation;
          expect(panel.stations!.length).toBe(4);
          for (const p of [panel, ...panel.stations!]) {
            const N = [0, 0],
              M = [0, 0];
            for (const row of path) {
              const ply = row[1]!,
                j = row[2]!,
                z = row[8]!;
              const point = p.layers[ply]!.points![j]!;
              expect(point.z).toBeCloseTo(z, 14);
              // Recover the transverse strain from volume-preserving J2 flow and isotropic elasticity.
              const ez =
                -point.plasticStrain[0]! -
                point.plasticStrain[1]! -
                (0.25 * (point.stress[0]! + point.stress[1]!)) / (ply ? 1600 : 1000);
              thicknessError = Math.max(thicknessError, Math.abs(ez - row[9]!));
              expect(Math.abs(row[12]!)).toBeLessThan(1e-10);
              const weight = ((ply ? 0.06 : 0.04) / 24) * [1, 4, 2, 4, 2, 4, 2, 4, 1][j]!;
              for (let i = 0; i < 2; i++) {
                const stress = row[10 + i]!;
                stressError = Math.max(stressError, Math.abs(stress - point.stress[i]!));
                N[i]! += weight * stress;
                M[i]! += z * weight * stress;
              }
            }
            for (let i = 0; i < 2; i++) {
              forceError = Math.max(forceError, Math.abs(N[i]! - p.membrane[i]!));
              momentError = Math.max(momentError, Math.abs(M[i]! - p.moment[i]!));
            }
          }
        }
      }
    expect(thicknessError).toBeLessThan(1e-12);
    expect(stressError).toBeLessThan(1e-9);
    expect(forceError).toBeLessThan(1e-10);
    expect(momentError).toBeLessThan(1e-11);
  });

  it('reproduces uniaxial flow, elastic unloading, permanent set and reverse yield with the correct work', () => {
    for (const s of [createSpatialShell(homogeneous()), createSparseSpatialShell(homogeneous())]) {
      const volume = 0.2 * 0.2 * 0.1;
      for (const [sigma, epsP, alpha] of [
        [50, 0.1, 0.1],
        [0, 0.1, 0.1],
        [-50, 0.1, 0.1],
        [-55, 0.05, 0.15],
      ] as const) {
        const x = sigma / 1000 + epsP,
          y = (-0.25 * sigma) / 1000 - 0.5 * epsP;
        prescribe(s, x, y);
        solve(s);
        const state = response(s);
        const p = state.elements[0]!.layers[0]!.points![0]!;
        expect(norm(p.stress, [sigma, 0, 0])).toBeLessThan(1e-10);
        expect(norm(p.plasticStrain, [epsP, -epsP / 2, 0])).toBeLessThan(1e-12);
        expect(p.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
        expect(p.yieldStress).toBeCloseTo(40 + 100 * alpha, 10);
        expect(state.elastic).toBeCloseTo((volume * sigma * sigma) / 2000, 12);
        expect(state.hardening).toBeCloseTo(volume * 50 * alpha * alpha, 12);
        expect(state.dissipated).toBeCloseTo(volume * 40 * alpha, 12);
        expect(state.dissipated).toBe(state.plasticDissipation);
        expect(s.reaction[6]! + s.reaction[12]!).toBeCloseTo(
          0.2 * 0.1 * Math.sqrt(1 + 2 * x) * sigma,
          10
        );
        expect(state.plasticHistory).toEqual(s.plasticHistory);
      }
    }
  });

  it('converges to the elastic-core moment of an ideal plastic section in saddle bending', () => {
    const k = 1.8;
    const yieldStress = 40,
      shear = 400;
    const core = yieldStress / (Math.sqrt(3) * 2 * shear * k),
      b = 0.05;
    const exact =
      2 *
      ((2 * shear * k * core ** 3) / 3 +
        ((yieldStress / Math.sqrt(3)) * (b * b - core * core)) / 2);
    const errors = [];
    for (const points of [3, 9, 17, 33, 65]) {
      const s = createSpatialShell(homogeneous({ yieldStress, points }));
      prescribe(s, 0, 0, k, -k);
      solve(s);
      const panel = spatialShellResponse(s).elements[0]!;
      expect(Math.hypot(...panel.membrane)).toBeLessThan(1e-12);
      expect(panel.moment[1]!).toBeCloseTo(-panel.moment[0]!, 11);
      const sites = panel.layers[0]!.points!;
      expect(sites[(points - 1) / 2]!.equivalentPlasticStrain).toBe(0);
      expect(sites[0]!.equivalentPlasticStrain).toBeGreaterThan(0);
      errors.push(Math.abs(panel.moment[0]! / exact - 1));
    }
    expect(errors.at(-1)!).toBeLessThan(5e-4);
    expect(errors.at(-1)!).toBeLessThan(errors[0]! / 100);
  });
  it('rotates Hill yield axes and gives the analytical shear return including engineering flow', () => {
    const hill = { f: 2.5, g: 0.5, h: 0.5, n: 2 };
    const material = { ...layer(1000, 0.1), plasticity: { ...plasticity, hill } };
    function test(angle: number, ex: number, ey: number) {
      const s = createSpatialShell({
        nodes,
        elements: [{ nodes: ids, layers: [{ ...material, angle }] }],
      });
      prescribe(s, ex, ey);
      solve(s);
      return spatialShellResponse(s).elements[0]!;
    }
    // A 30 Pa uniaxial elastic prediction lies inside the 1-axis surface
    // and outside the 2-axis surface with strength 40 / sqrt(3) Pa.
    const aligned = test(0, 0.03, -0.0075),
      turned = test(Math.PI / 2, 0.03, -0.0075);
    expect(aligned.layers[0]!.points![0]!.equivalentPlasticStrain).toBe(0);
    expect(turned.layers[0]!.points![0]!.equivalentPlasticStrain).toBeGreaterThan(0);
    const diagonal = test(Math.PI / 4, 0.06, -0.06);
    const p = diagonal.layers[0]!.points![0]!;
    // Material gamma12 = -0.12. q=2|tau|, gammaP = -2 alpha.
    const alpha = (2 * 400 * 0.12 - 40) / (4 * 400 + 100);
    expect(p.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
    expect(norm(p.plasticStrain, [0, 0, -2 * alpha])).toBeLessThan(1e-12);
    const tau = -(40 + 100 * alpha) / 2;
    expect(norm(p.stress, [0, 0, tau])).toBeLessThan(1e-11);
    expect(norm(diagonal.membrane, [-tau * 0.1, tau * 0.1, 0])).toBeLessThan(1e-11);
  });

  it('differentiates the full incremental potential and physical tangent of a mixed layup after prior yield', () => {
    const lower = {
      ...layer(1000, 0.04),
      young1: 1700,
      angle: 0.49,
      plasticity: { yieldStress: 20, hardening: 150, hill: { f: 0.8, g: 1.1, h: 0.32, n: 2.2 } },
    };
    const upper = { ...layer(2000, 0.06), angle: -0.71, young2: 600 };
    const s = createSpatialShell({ nodes, elements: [{ nodes: ids, layers: [lower, upper] }] });
    prescribe(s, 0.05, 0.01, 0.33, -0.2);
    solve(s);
    const history = s.plasticHistory.slice();
    s.displacement[6]! += 0.016;
    s.displacement[10]! -= 0.009;
    s.displacement[8]! += 0.011;
    s.rotation.set(axis([0.6, 0.8, 0], -0.13), 4);
    const state = spatialShellResponse(s);
    const panel = state.elements[0]!;
    expect(panel.layers[1]!.points).toBeUndefined();
    expect(panel.stations!.some((g) => g.layers[0]!.points!.some((p) => p.increment > 0))).toBe(
      true
    );
    const corner = panel.stations![2]!;
    expect(
      spatialShellResponse(s, s.displacement, s.rotation, corner.r, corner.s).elements[0]!.layers
    ).toEqual(corner.layers);
    expect(() => spatialShellResponse(s, s.displacement, s.rotation, 0.5, 0)).toThrow(/station/);
    const energy = (r: typeof state) => r.elastic + r.hardening + r.dissipated;
    let errForce = 0,
      errTangent = 0;
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(i / 6),
        k = i % 6,
        h = 2e-7;
      const probe = (dx: number) => {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        if (k < 3) u[3 * a + k]! += dx;
        else
          q.set(
            times(
              axis(
                [3, 4, 5].map((r) => Number(k === r)),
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
      errForce = Math.max(
        errForce,
        Math.abs((energy(plus) - energy(minus)) / (2 * h) - state.internal[i]!)
      );
      for (let j = 0; j < 24; j++)
        errTangent = Math.max(
          errTangent,
          Math.abs((plus.internal[j]! - minus.internal[j]!) / (2 * h) - state.tangent[j]![i]!)
        );
    }
    expect(errForce).toBeLessThan(2e-8);
    expect(errTangent).toBeLessThan(2e-6);
    // A large change of observer must leave material components and history unchanged.
    const turn = axis([0, 0.6, 0.8], 2.1);
    for (let a = 0; a < 4; a++) {
      const x = Array.from(
        s.rest.slice(3 * a, 3 * a + 3),
        (v, k) => v + s.displacement[3 * a + k]!
      );
      s.displacement.set(
        rotate(turn, x).map((v, k) => v - s.rest[3 * a + k]!),
        3 * a
      );
      s.rotation.set(times(turn, Array.from(s.rotation.slice(4 * a, 4 * a + 4))), 4 * a);
    }
    const rotated = spatialShellResponse(s);
    expect(norm(state.plasticHistory, rotated.plasticHistory)).toBeLessThan(1e-12);
    expect(energy(rotated)).toBeCloseTo(energy(state), 11);
    expect(s.plasticHistory).toEqual(history);
  });

  it('solves static loading and unloading plus a transient with independent nodal inertia', () => {
    const input = {
      ...homogeneous(),
      nodes: nodes.map(({ position }) => ({
        position,
        fixed: [position[0]! < 0, position[1]! < 0, true, true, true, true],
      })),
    };
    const fx = Math.sqrt(1 + 2 * 0.15),
      fy = Math.sqrt(1 - 2 * 0.0625);
    const dt = 0.02;
    const mass = (0.2 * 0.2 * 0.1) / 4;
    for (const dynamic of [false, true]) {
      for (const s of [createSpatialShell(input), createSparseSpatialShell(input)]) {
        const tension = 50 * 0.1 * 0.2 * fx;
        s.load[6] = s.load[12] = tension / 2 + (dynamic ? (mass * 0.2 * (fx - 1)) / (dt * dt) : 0);
        s.load[13] = s.load[19] = dynamic ? (mass * 0.2 * (fy - 1)) / (dt * dt) : 0;
        if (dynamic) {
          if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
          else stepSparseSpatialShell(s, dt);
        } else solve(s);
        expect(s.reaction[0]! + s.reaction[18]!).toBeCloseTo(-tension, 8);
        expect(s.displacement[6]!).toBeCloseTo(0.2 * (fx - 1), 9);
        expect(s.displacement[7]!).toBeCloseTo(0.2 * (fy - 1), 9);
        expect(response(s).elements[0]!.layers[0]!.points![0]!.equivalentPlasticStrain).toBeCloseTo(
          0.1,
          8
        );
        if (!dynamic) {
          s.load.fill(0);
          solve(s, 3);
          expect(s.displacement[6]!).toBeCloseTo(0.2 * (Math.sqrt(1.2) - 1), 8);
          expect(s.displacement[7]!).toBeCloseTo(0.2 * (Math.sqrt(0.9) - 1), 8);
          expect(Math.hypot(...s.reaction)).toBeLessThan(1e-8);
        }
      }
    }
  });

  it('estimates path errors in fully prescribed plastic motions and rolls back failed intervals', () => {
    const accepted: Float64Array[] = [];
    for (const s of [createSpatialShell(laminate), createSparseSpatialShell(laminate)]) {
      prescribe(s, 0.08, 0.017);
      solve(s);
      prescribe(s, -0.03, 0.085);
      const before = structuredClone(s);
      expect(() => stepAdaptive(s, 0.01, { method: 'sdirk2' })).toThrow(/history/);
      // All degrees of freedom are restrained. Only plastic history can force a rejection.
      expect(() =>
        stepAdaptive(s, 0.01, { relativeTolerance: 0, strainTolerance: 1e-11, maxAttempts: 1 })
      ).toThrow(AdaptiveStepError);
      expect(s).toEqual(before);
      const report = stepAdaptive(s, 0.01, { relativeTolerance: 0.005, strainTolerance: 0.00001 });
      expect(report.method).toBe('backward-euler');
      expect(report.rejected).toBeGreaterThan(0);
      expect(s.time).toBe(0.01);
      expect(s.plasticHistory).not.toEqual(before.plasticHistory);
      accepted.push(s.plasticHistory.slice());
      // A later reversed/degenerate panel fails after a valid plastic substep.
      for (let i = 0; i < 4; i++) s.prescribed[6 * i] = -1.25 * s.rest[3 * i]!;
      const good = structuredClone(s);
      expect(() => solve(s, 2)).toThrow();
      expect(s).toEqual(good);
      expect(() =>
        s.type === 'spatial-shell'
          ? stepSpatialShell(s, 0.01, { steps: 2 })
          : stepSparseSpatialShell(s, 0.01, { steps: 2 })
      ).toThrow();
      expect(s).toEqual(good);
    }
    expect(accepted[0]).toEqual(accepted[1]!);
  });

  it('round-trips both scenario formats and leaves the same permanent bend in sparse and dense models', () => {
    for (const type of ['spatial-shell', 'sparse-spatial-shell'] as const)
      for (const format of ['json', 'yaml'] as const) {
        const options: SpatialShellOptions = laminate;
        const model = loadContinuum(
          serializeContinuum({ version: 1, type, options }, format),
          format
        );
        if (model.type !== type) throw Error();
        expect(model.plasticHistory.length).toBe(2 * 5 * 9 * 4);
      }
    const yaml = readFileSync(
      new URL('../../examples/shell-plastic.yaml', import.meta.url),
      'utf8'
    );
    const sparse = loadContinuum(yaml, 'yaml'),
      dense = loadContinuum(yaml.replace('sparse-spatial-shell', 'spatial-shell'), 'yaml');
    if (sparse.type !== 'sparse-spatial-shell' || dense.type !== 'spatial-shell') throw Error();
    for (const bend of [true, false]) {
      for (const s of [sparse, dense]) {
        if (!bend) s.load.fill(0);
        expect(solve(s, 8).residual).toBeLessThan(1e-8);
        expect(s.reaction[2]! + s.reaction[8]!).toBeCloseTo(bend ? 1.3 : 0, 8);
        expect(s.displacement.at(-1)!).toBeCloseTo(bend ? -0.104204967 : -0.015504456, 8);
        const state = response(s);
        expect(state.plasticDissipation).toBeCloseTo(0.013706532, 8);
        expect(state.elements.at(-1)!.layers[1]!.points!.at(-1)!.equivalentPlasticStrain).toBe(0);
        expect(
          state.elements[0]!.layers[1]!.points!.at(-1)!.equivalentPlasticStrain
        ).toBeGreaterThan(0);
      }
      expect(norm(sparse.displacement, dense.displacement)).toBeLessThan(1e-10);
      expect(norm(sparse.plasticHistory, dense.plasticHistory)).toBeLessThan(1e-10);
    }
  }, 60000);

  it('adds cohesive dissipation to bulk plastic dissipation only once', () => {
    const element = homogeneous().elements[0]!;
    const s = createSpatialShell({
      nodes: [
        ...nodes,
        ...nodes.map((n) => ({ ...n, position: [n.position[0]!, n.position[1]!, 0.1] })),
      ],
      elements: [element, { ...element, nodes: [4, 5, 6, 7] }],
      interfaces: [
        {
          lower: 0,
          upper: 1,
          normalStiffness: 20000,
          shearStiffness: 10000,
          strength: 100,
          fractureEnergy: 1,
        },
      ],
    });
    prescribe(s, 0.15, -0.0625);
    for (let a = 0; a < 4; a++) {
      s.prescribed.copyWithin(24 + 6 * a, 6 * a, 6 * a + 6);
      s.prescribed[26 + 6 * a] = 0.025;
    }
    solve(s);
    const state = response(s);
    expect(state.interfaces[0]!.dissipated).toBeCloseTo(0.04, 11);
    expect(state.plasticDissipation).toBeCloseTo(0.032, 11);
    expect(state.dissipated).toBeCloseTo(0.072, 11);
    expect(s.separationHistory.every((x) => x >= 0.02)).toBe(true);
  });

  it('retains the elastic response below yield on a curved laminate with a large contrast in ply moduli', () => {
    const curved = nodes.map((node, i) => ({
      ...node,
      position: [node.position[0]!, node.position[1]!, i === 2 ? 0.035 : 0],
    }));
    const plies = [{ ...layer(2e9, 0.002), angle: 0.65, young1: 4e9 }, layer(1e7, 0.001)];
    const bare = createSpatialShell({ nodes: curved, elements: [{ nodes: ids, layers: plies }] });
    const rich = createSpatialShell({
      nodes: curved,
      elements: [
        { nodes: ids, layers: plies.map((p) => ({ ...p, plasticity: { yieldStress: 2e8 } })) },
      ],
    });
    const u = bare.displacement.slice();
    u[4] = 0.001;
    const q = bare.rotation.slice();
    q.set(axis([1, 0, 0], 0.07), 8);
    const a = spatialShellResponse(bare, u, q),
      b = spatialShellResponse(rich, u, q);
    expect(b.plasticHistory.some(Boolean)).toBe(false);
    expect(b.plasticDissipation).toBe(0);
    expect(Math.abs(b.elastic / a.elastic - 1)).toBeLessThan(1e-13);
    expect(norm(a.internal, b.internal) / Math.hypot(...a.internal)).toBeLessThan(1e-13);
    for (const [i, row] of a.tangent.entries())
      expect(norm(row, b.tangent[i]!) / Math.hypot(...row)).toBeLessThan(1e-13);
  });
  it('validates per-ply fields, points, matrix coefficients and accepted state', () => {
    for (const bad of [
      { yieldStress: 0 },
      { yieldStress: 40, hardening: -1 },
      { yieldStress: 40, points: 4 },
      { yieldStress: 40, points: 67 },
      { yieldStress: 40, hill: { f: 1, g: 1, h: 0.5, n: 0 } },
      { yieldStress: 40, foo: 2 },
      { yieldStress: 40, points: NaN },
    ]) {
      expect(() => createSpatialShell(homogeneous(bad))).toThrow();
    }
    expect(() => createShell(homogeneous())).toThrow();
    const invalid = { ...laminate, elements: [{ ...laminate.elements[0]!, plasticity }] };
    expect(() => createSparseSpatialShell(invalid)).toThrow();
    const s = createSpatialShell(laminate);
    s.plasticHistory[3] = -1;
    expect(() => spatialShellResponse(s)).toThrow(/plastic strain/);
    s.plasticHistory[3] = NaN;
    expect(() => solve(s)).toThrow();
  });
});
