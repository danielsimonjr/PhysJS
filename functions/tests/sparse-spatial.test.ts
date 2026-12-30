import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  createSpatialShell,
  createSparseSpatialShell,
  spatialBeamResponse,
  sparseSpatialBeamResponse,
  spatialBeamRotation,
  spatialShellResponse,
  sparseSpatialShellResponse,
  spatialShellRotation,
  spatialShellPressure,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  serializeContinuum,
  loadContinuum,
  SparseSolveError,
  type SpatialBeamOptions,
  type SpatialShellOptions,
  type SparseSpatialSolveResult,
} from '../src/continuum';

const section = {
  area: 1,
  density: 1,
  young: 1000,
  shear: 400,
  iy: 0.002,
  iz: 0.001,
  torsion: 0.003,
  up: [0, 1, 0],
};
function beam(n: number): SpatialBeamOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: new Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({ ...section, nodes: [i, i + 1] })),
  };
}
const example = (name: string) =>
  readFileSync(new URL('../../examples/' + name + '.yaml', import.meta.url), 'utf8');
const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
function check(report: SparseSpatialSolveResult, n: number) {
  expect(report.linear).toHaveLength(report.iterations);
  expect(report.linear.length).toBeGreaterThan(0);
  for (const r of report.linear) {
    expect(r.freeDofs).toBe(n);
    expect(r.converged).toBe(true);
    expect(r.residual).toBeLessThanOrEqual(r.tolerance);
    expect(r.nonzeros).toBeGreaterThanOrEqual(n);
    expect(r.factorNonzeros).toBeGreaterThanOrEqual(2 * n);
  }
}
function compareTangent(s: CsrMatrix, d: number[][]) {
  expect(s.format).toBe('csr');
  expect(s.rows).toBe(d.length);
  let max = 0;
  for (const [i, row] of d.entries())
    for (const [j, v] of row.entries())
      max = Math.max(max, Math.abs(v - s.get(i, j)) / (1 + Math.abs(v)));
  expect(max).toBeLessThan(1e-11);
}

describe('sparse nonlinear beams', () => {
  it('uses the full nonsymmetric tangent with follower torque, handles motion of a support and converges to the dense path', () => {
    const options = beam(8);
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options })
    );
    if (s.type !== 'sparse-spatial-beam') throw Error();
    const d = createSpatialBeam(options);
    for (const m of [s, d]) {
      m.load.set([0, -1, 0.75], 48);
      m.localTorque[24] = 0.3;
    }
    check(solveSparseSpatialBeam(s, { steps: 4, linear: { ordering: 'COLAMD' } }), 48);
    solveSpatialBeam(d, { steps: 4 });
    // ChElementBeamEuler measured under the same static load.
    expect(
      norm(
        s.displacement.slice(-3),
        [-0.05725401832484123, -0.2798950982737204, 0.12374204607226144]
      )
    ).toBeLessThan(0.000364);
    expect(
      norm(
        spatialBeamRotation(s, 8),
        [0.22376614953406987, -0.23145258993033793, -0.40282358139574626]
      )
    ).toBeLessThan(0.000748);
    expect(norm(s.displacement, d.displacement)).toBeLessThan(1e-11);
    expect(norm(s.reaction, d.reaction)).toBeLessThan(1e-9);
    const trial = sparseSpatialBeamResponse(s),
      reference = spatialBeamResponse(d, s.displacement, s.rotation);
    compareTangent(trial.tangent, reference.tangent);
    expect(trial.elements).toEqual(reference.elements);
    expect(trial.internal).toEqual(reference.internal);
    expect(Math.abs(trial.tangent.get(52, 53) - trial.tangent.get(53, 52))).toBeGreaterThan(0.1);
    for (const m of [s, d]) {
      m.load[49] = -0.1;
      m.localTorque[24] = -0.15;
      m.prescribed[1] = 0.001;
      m.prescribed[4] = 0.002;
    }
    check(stepSparseSpatialBeam(s, 0.01, { steps: 5, linear: { ordering: 'MMD_AT_PLUS_A' } }), 48);
    stepSpatialBeam(d, 0.01, { steps: 5 });
    expect(norm(s.displacement, d.displacement)).toBeLessThan(1e-10);
    expect(norm(s.velocity, d.velocity)).toBeLessThan(1e-8);
    expect(norm(s.reaction, d.reaction)).toBeLessThan(1e-8);
    expect(norm(s.rotation, d.rotation)).toBeLessThan(1e-10);
    expect(s.previousTarget).toEqual(s.prescribed);
    expect(s.previousTorque).toEqual(s.localTorque);
  });
  it('compares backward Euler torsion and transverse tip motion with PyChrono 10.0.0 after twenty 1 ms steps', () => {
    for (const [n, twist] of [
      [4, 0.1044459552104085],
      [8, 0.09931529101372968],
      [16, 0.10004021338688988],
    ] as const) {
      const s = createSparseSpatialBeam(beam(n));
      s.localTorque[3 * n] = 0.3;
      stepSparseSpatialBeam(s, 0.02, { steps: 20 });
      expect(spatialBeamRotation(s, n)[0]).toBeCloseTo(twist, 12);
    }
    const s = createSparseSpatialBeam(beam(16)),
      d = createSpatialBeam(beam(16));
    for (const m of [s, d]) {
      m.localTorque[48] = 0.3;
      m.load.set([0, -1, 0.75], 96);
    }
    check(stepSparseSpatialBeam(s, 0.02, { steps: 20 }), 96);
    stepSpatialBeam(d, 0.02, { steps: 20 });
    expect(norm(s.velocity, d.velocity)).toBeLessThan(1e-9);
    const dp = norm(
      s.displacement.slice(-3),
      [-1.489654420494535e-5, -0.0026102041325307876, 0.0017204577439293434]
    );
    const dr = norm(
      spatialBeamRotation(s, 16),
      [0.10002653985868036, -0.010127543585389248, -0.01642090143280473]
    );
    expect(dp).toBeLessThan(0.000148);
    expect(dr).toBeLessThan(0.001009);
  }, 20000);
  it('twists and releases a 3072-DOF cantilever, following the discrete wave equation towards the continuum limit', () => {
    const coarse = loadContinuum(example('sparse-spatial-beam'), 'yaml');
    if (coarse.type !== 'sparse-spatial-beam') throw Error();
    solveSparseSpatialBeam(coarse);
    expect(spatialBeamRotation(coarse, 2)[0]).toBeCloseTo(1.5, 10);
    expect(() => createSpatialBeam(beam(512))).toThrow(/256/);
    let last = Infinity;
    for (const n of [128, 256, 512]) {
      const s = createSparseSpatialBeam(beam(n));
      s.localTorque[3 * n] = 1.8;
      const r = solveSparseSpatialBeam(s);
      check(r, 6 * n);
      expect(spatialBeamRotation(s, n)[0]).toBeCloseTo(1.5, 10);
      expect(s.reaction[3]).toBeCloseTo(-1.8, 10);
      expect(r.linear[0]!.nonzeros).toBeLessThan(27 * n);
      expect(r.linear[0]!.factorNonzeros).toBeLessThan(42 * n);
      s.localTorque.fill(0);
      const released = stepSparseSpatialBeam(s, 0.001);
      check(released, 6 * n);
      expect(released.linear[0]!.nonzeros).toBeLessThan(55 * n);
      expect(released.linear[0]!.factorNonzeros).toBeLessThan(80 * n);
      // The discrete homogeneous correction at station j is proportional
      // to sinh(j k). The free endpoint has half the interior rotary mass.
      const k = Math.acosh(1 + 1 / (2 * (0.02 * n) ** 2));
      const tip = spatialBeamRotation(s, n)[0]!;
      expect(tip).toBeCloseTo(1.5 * (1 - Math.tanh(n * k) / (n * Math.sinh(k))), 10);
      const error = Math.abs(tip - 1.47);
      expect(error).toBeLessThan(last * 0.27);
      last = error;
    }
  }, 30000);
  it('preserves the complete state across factor, linear tolerance and Newton failures', () => {
    const s = createSparseSpatialBeam(beam(4));
    expect(() =>
      solveSparseSpatialBeam(s, { linear: { relativeTolerance: 0, absoluteTolerance: 0 } })
    ).toThrow(/tolerances/);
    expect(() => solveSparseSpatialBeam(s, { linear: { maxRefinements: -1 } })).toThrow(
      /maxRefinements/
    );
    expect(() =>
      solveSparseSpatialBeam(s, { linear: { ordering: 'invalid' as 'NATURAL' } })
    ).toThrow(/ordering/);
    s.localTorque[12] = 0.3;
    solveSparseSpatialBeam(s);
    s.load[25] = -1;
    s.prescribed[2] = 0.01;
    s.localTorque[12] = 0.1;
    const before = structuredClone(s);
    expect(() =>
      solveSparseSpatialBeam(s, {
        linear: { relativeTolerance: 0, absoluteTolerance: 1e-22, maxRefinements: 0 },
      })
    ).toThrow(SparseSolveError);
    expect(() => stepSparseSpatialBeam(s, 0.01, { steps: 2, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
    const free = createSparseSpatialBeam({
      ...beam(1),
      nodes: [{ position: [0, 0, 0] }, { position: [1, 0, 0], load: [1, 0, 0, 0, 0, 0] }],
    });
    const snapshot = structuredClone(free);
    expect(() => solveSparseSpatialBeam(free)).toThrow(SparseSolveError);
    expect(free).toEqual(snapshot);
  });
});

const isotropic = { young: 60000, poisson: 0, thickness: 0.1, density: 1 };
function strip(n: number): SpatialShellOptions {
  return {
    nodes: Array.from({ length: 2 * (n + 1) }, (_, i) => ({
      position: [Math.floor(i / 2) / n, i % 2 ? 0.1 : -0.1, 0],
      fixed: new Array<boolean>(6).fill(i < 2),
      load: [0, 0, i >= 2 * n ? 0.5 : 0, 0, 0, 0],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      ...isotropic,
      nodes: [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1],
    })),
  };
}
describe('sparse nonlinear shells', () => {
  for (const sample of ['curved-shell', 'spatial-shell', 'peel']) {
    it(
      'matches the dense tangent, reactions and dynamics for ' + sample,
      () => {
        const source = example(sample);
        const s = loadContinuum(
          source.replace('type: spatial-shell', 'type: sparse-spatial-shell'),
          'yaml'
        );
        const d = loadContinuum(source, 'yaml');
        if (d.type !== 'spatial-shell' || s.type !== 'sparse-spatial-shell') throw Error();
        solveSpatialShell(d, { steps: 4 });
        check(solveSparseSpatialShell(s, { steps: 4 }), s.free.length);
        expect(norm(s.displacement, d.displacement)).toBeLessThan(1e-10);
        expect(norm(s.reaction, d.reaction)).toBeLessThan(1e-8);
        expect(norm(spatialShellPressure(s), spatialShellPressure(d))).toBeLessThan(1e-10);
        // Evaluate at one common pose and history on a noncentral station.
        const u = s.displacement.slice();
        u[8]! += 0.0001;
        const r = sparseSpatialShellResponse(s, u, s.rotation, -0.3, 0.4);
        const reference = spatialShellResponse(
          { ...d, separationHistory: s.separationHistory },
          u,
          s.rotation,
          -0.3,
          0.4
        );
        compareTangent(r.tangent, reference.tangent);
        expect(r.elements).toEqual(reference.elements);
        expect(r.interfaces).toEqual(reference.interfaces);
        expect(r.internal).toEqual(reference.internal);
        if (sample === 'peel') {
          expect(sparseSpatialShellResponse(s).dissipated).toBeCloseTo(0.02575935034933, 9);
          expect(norm(s.separationHistory, d.separationHistory)).toBeLessThan(1e-10);
        }
        for (const m of [s, d]) {
          m.pressure.fill(0);
          m.prescribed.fill(0);
        }
        check(stepSparseSpatialShell(s, 0.002, { steps: 4 }), s.free.length);
        stepSpatialShell(d, 0.002, { steps: 4 });
        expect(norm(s.velocity, d.velocity)).toBeLessThan(1e-7);
        expect(norm(s.reaction, d.reaction)).toBeLessThan(1e-7);
        expect(norm(s.separationHistory, d.separationHistory)).toBeLessThan(1e-9);
        expect(s.previousPressure).toEqual(s.pressure);
        expect(s.time).toBe(d.time);
      },
      15000
    );
  }
  it('tracks the static and transient tip loads measured on the Chrono Reissner strip', () => {
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options: strip(16) })
    );
    if (s.type !== 'sparse-spatial-shell') throw Error();
    check(solveSparseSpatialShell(s, { steps: 4 }), 192);
    expect(
      norm(
        s.displacement.slice(-3),
        [-0.05656547213912788, -1.5848278245300662e-10, 0.3032894539781466]
      )
    ).toBeLessThan(0.000363);
    expect(Math.abs(spatialShellRotation(s, 33)[1]! + 0.4613050800581799)).toBeLessThan(0.00016);
    const t = loadContinuum(
      readFileSync(new URL('../../examples/sparse-spatial-shell.json', import.meta.url), 'utf8')
    );
    if (t.type !== 'sparse-spatial-shell') throw Error();
    check(stepSparseSpatialShell(t, 0.01, { steps: 10 }), 48);
    expect(Math.abs(t.displacement.at(-1)! - 0.016261702761808876)).toBeLessThan(0.00016);
    expect(Math.abs(spatialShellRotation(t, 9)[1]! + 0.05383871573741791)).toBeLessThan(0.0006);
  }, 15000);
  it('balances finite extension on a 16 by 16 membrane mesh beyond the dense size limit', () => {
    const n = 16,
      d = n + 1,
      stretch = 1.002;
    const traction = 3000 * stretch * (stretch ** 2 - 1);
    const nodes = Array.from({ length: d * d }, (_, i) => {
      const x = i % d,
        y = Math.floor(i / d);
      const w = y === 0 || y === n ? 0.5 : 1;
      return {
        position: [x / n, y / n, 0],
        fixed: new Array<boolean>(6).fill(!x),
        load: [x === n ? (w * traction) / n : 0, 0, 0, 0, 0, 0],
      };
    });
    const elements = Array.from({ length: n * n }, (_, k) => {
      const i = (k % n) + Math.floor(k / n) * d;
      return { ...isotropic, nodes: [i, i + 1, i + 1 + d, i + d] };
    });
    expect(() => createSpatialShell({ nodes, elements })).toThrow(/256/);
    const s = createSparseSpatialShell({ nodes, elements });
    const r = solveSparseSpatialShell(s);
    check(r, 1632);
    for (const solve of r.linear) {
      expect(solve.nonzeros).toBeLessThan(32 * 1632);
      expect(solve.factorNonzeros).toBeLessThan(180 * 1632);
    }
    for (const [i, x] of s.rest.entries())
      expect(s.displacement[i]).toBeCloseTo(i % 3 === 0 ? (stretch - 1) * x : 0, 10);
    expect(s.reaction.reduce((sum, v, i) => (i % 6 === 0 ? sum + v : sum), 0)).toBeCloseTo(
      -traction,
      9
    );
  }, 30000);
  it('keeps cohesive damage, pressure, support and pose atomic after a failed load or time interval', () => {
    const source = example('peel').replace('type: spatial-shell', 'type: sparse-spatial-shell');
    const s = loadContinuum(source, 'yaml');
    if (s.type !== 'sparse-spatial-shell') throw Error();
    solveSparseSpatialShell(s, { steps: 4 });
    s.prescribed[62] = s.prescribed[68] = 0.12;
    s.pressure.fill(0.1);
    const before = structuredClone(s);
    expect(() => solveSparseSpatialShell(s, { steps: 4, maxIterations: 1 })).toThrow();
    expect(() => stepSparseSpatialShell(s, 0.01, { steps: 4, maxIterations: 1 })).toThrow();
    expect(() =>
      solveSparseSpatialShell(s, {
        linear: { absoluteTolerance: 1e-22, relativeTolerance: 0, maxRefinements: 0 },
      })
    ).toThrow(SparseSolveError);
    expect(s).toEqual(before);
    expect(() => sparseSpatialShellResponse(s, s.displacement, s.rotation, 1.2)).toThrow();
    expect(() => stepSparseSpatialShell(s, 0)).toThrow();
  });
});
