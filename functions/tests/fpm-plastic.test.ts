import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as mul,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamCheckpoint,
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
  type FpmSpatialElement,
} from '../src/index';
import { diagonal, model, read } from './fixtures/fpm-model';

const exact = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 };
const limits = (a = 0) => ({
  yield: [8, 0.18, 0.15, 0.06, 0.036, 0.03].map((x) => x * (1 - 0.4 * a)),
  hardening: [120, 1.4, 1.3, 0.24, 0.18, 0.13].map((x) => x * (1 + 0.3 * a)),
  kinematicHardening: [50, 0.8, 0.42, 0.1, 0.09, 0.07].map((x) => x * (1 - 0.2 * a)),
});
function input(fields: Partial<FpmSpatialElement> = {}, fixed = false, elastic = false) {
  const { nodes } = model();
  if (fixed) nodes[1]!.fixed.fill(true);
  const element: FpmSpatialElement = {
    nodes: [0, 1],
    up: [0, 1, 0],
    formulation: 'chrono-10',
    rigidityMatrix: diagonal([800, 12, 8, 2, 1.2, 1]),
    massMatrix: diagonal([1, 1, 1, 0.016, 0.006, 0.01]),
    ...(!elastic && { plasticity: limits() }),
    ...fields,
  };
  return { nodes, elements: [element] };
}
const full = { ...model(1, 'chrono-10').elements[0]!, endPlasticity: limits(1) };
function close(a: ArrayLike<number>, b: ArrayLike<number>, tol = 3e-12) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(tol);
}

it('compares Chrono FPM B and Cosserat return paths with independent incremental minimization', () => {
  const native = read('plastic-stations'),
    minimum = read('plastic-minimum');
  expect(native).toHaveLength(120);
  expect(minimum).toHaveLength(native.length);
  for (const path of [2, 3, 4]) {
    const m = createSpatialBeam(input(path === 4 ? full : {}, true));
    let delta = 0,
      seen = 0;
    for (let step = 0; step < 20; step++) {
      const rows = native.flatMap((r, i) => (r[1] === path && r[2] === step ? [i] : []));
      const r = native[rows[0]!]!;
      m.prescribed.set(r.slice(7, 10), 3);
      m.prescribed[6] = r[6]!;
      m.prescribed.set(r.slice(10, 13), 9);
      solveSpatialBeam(m);
      const stations = spatialBeamResponse(m).elements[0]!.fpmStations!;
      for (const i of rows) {
        const a = native[i]!,
          b = minimum[i]!,
          p = stations[a[3]!]!;
        close([p.t, ...p.strain], [a[4]!, ...a.slice(13, 19)]);
        close([...p.stress, ...p.plasticStrain, ...p.accumulated], b.slice(19));
        if (path === 2) close([...p.stress, ...p.plasticStrain, ...p.accumulated], a.slice(19));
        delta = Math.max(delta, ...p.stress.map((x, j) => Math.abs(x - a[j + 19]!)));
        seen++;
      }
    }
    expect(seen).toBe(path === 4 ? 80 : 20);
    // Chrono's lumped return skips Y shear in this control. Its coupled
    // results also differ from the constrained incremental minimum.
    if (path === 3) expect(delta).toBeCloseTo(0.1229577465, 8);
    if (path === 4) expect(delta).toBeCloseTo(0.0578786129, 8);
  }
});

it('keeps axial extension and twist after release, with separate work and hardening terms', () => {
  const du = 2 / 170,
    dt = 0.012 / 0.34;
  const m = createSpatialBeam(input());
  m.load[6] = 10;
  m.load[9] = 0.072;
  solveSpatialBeam(m, { steps: 4, ...exact });
  close(
    [m.displacement[3]!, spatialBeamRotation(m, 1)[0]!],
    [du + 10 / 800, dt + 0.072 / 2],
    1e-10
  );
  close([m.reaction[0]!, m.reaction[3]!], [-10, -0.072], 1e-10);
  const r = spatialBeamResponse(m);
  close(
    [r.elastic, r.hardening, r.dissipated, r.dissipation],
    [
      0.5 * (100 / 800 + 0.072 ** 2 / 2),
      0.5 * (170 * du ** 2 + 0.34 * dt ** 2),
      0,
      8 * du + 0.06 * dt,
    ],
    1e-10
  );
  m.load.fill(0);
  solveSpatialBeam(m, exact);
  close([m.displacement[3]!, spatialBeamRotation(m, 1)[0]!], [du, dt], 1e-10);
  expect(spatialBeamResponse(m).dissipation).toBeCloseTo(r.dissipation, 11);
});

it('resolves a moving yield front and returns stresses only where history is known', () => {
  const m = createSpatialBeam(input({ endPlasticity: { yield: limits(1).yield } }, true));
  m.prescribed[6] = 0.008;
  solveSpatialBeam(m);
  const stations = spatialBeamResponse(m).elements[0]!.fpmStations!;
  expect(stations.map((p) => p.accumulated[0]! > 0)).toEqual([false, false, true, true]);
  for (const p of stations) {
    const dp = Math.max(0, (6.4 - 8 * (1 - 0.4 * p.t)) / (800 + 170));
    const cut = spatialBeamSection(m, 0, p.t);
    close(
      [p.plasticStrain[0]!, cut.force[0]!, cut.elasticDensity],
      [dp, 6.4 - 800 * dp, 400 * (0.008 - dp) ** 2]
    );
    expect(cut.fpm).toEqual(p);
  }
  expect(() => spatialBeamSection(m, 0, 0.5)).toThrow(/Gauss/);
});

it('differentiates trial energy and all 12 spatial actions with a tapered coupled plastic law', () => {
  const m = createSpatialBeam(input(full));
  const u = Float64Array.from([0, 0, 0, 0.031, 0.063, -0.038]);
  const q = Float64Array.from([...axis([0, 1, 0], -0.06), ...axis([0.6, 0, 0.8], 0.19)]);
  const r = spatialBeamResponse(m, u, q);
  expect(r.dissipated).toBeGreaterThan(0.01);
  const energy = (x: typeof r) => x.elastic + x.hardening + x.dissipated;
  for (let j = 0; j < 12; j++) {
    const trial = (h: number) => {
      const a = u.slice(),
        b = q.slice(),
        node = j < 6 ? 0 : 1;
      if (j % 6 < 3) a[3 * node + (j % 3)]! += h;
      else
        b.set(
          mul(
            axis(
              [0, 1, 2].map((i) => Number(i === j % 3)),
              h
            ),
            Array.from(q.slice(4 * node, 4 * node + 4))
          ),
          4 * node
        );
      return spatialBeamResponse(m, a, b);
    };
    const h = 1e-6,
      p = trial(h),
      n = trial(-h);
    close([(energy(p) - energy(n)) / (2 * h)], [r.internal[j]!], 2e-8);
    close(
      p.internal.map((x, i) => (x - n.internal[i]!) / (2 * h)),
      r.tangent.map((row) => row[j]!),
      2e-6
    );
  }
  expect(m.plasticHistory.every((x) => x === 0)).toBe(true);
});

it('retains the elastic limit with both interpolation rules', () => {
  for (const formulation of ['chrono-10', 'equilibrated'] as const) {
    const opts = model(1, formulation).elements[0]!;
    const m = createSpatialBeam(input(opts)),
      e = createSpatialBeam(input(opts, false, true));
    const u = Float64Array.from([0, 0, 0, 0.0001, 0.001, -0.002]);
    const r = spatialBeamResponse(m, u),
      s = spatialBeamResponse(e, u);
    expect(r.dissipation).toBe(0);
    close(r.internal, s.internal);
    close(r.tangent.flat(), s.tangent.flat(), 2e-10);
  }
});

it('tracks the native single-span diagonal IGA extension and torsion pulse through reversal', () => {
  const m = createSpatialBeam(input({ historyRule: 'velocity-predictor' }));
  const motion = read('plastic-motion');
  expect(motion).toHaveLength(8);
  for (let i = 1; i <= 110; i++) {
    const load = i <= 30 ? 1 : i <= 42 ? 0 : i <= 80 ? -1 : 0;
    m.load[6] = 13 * load;
    m.load[9] = 0.12 * load;
    stepSpatialBeam(m, 0.002, exact);
    const r = motion.find((row) => row[2] === i);
    if (!r) continue;
    const p = spatialBeamResponse(m).elements[0]!.fpmStations![0]!;
    close(
      [
        m.displacement[3]!,
        spatialBeamRotation(m, 1)[0]!,
        m.velocity[6]!,
        m.velocity[9]!,
        p.plasticStrain[0]!,
        p.plasticStrain[3]!,
        p.accumulated[0]!,
        p.accumulated[3]!,
        p.stress[0]!,
        p.stress[3]!,
      ],
      r.slice(4, 14),
      1e-8
    );
  }
}, 30000);

it('restarts converged mixed histories across sparse and dense and rolls back on failed steps', () => {
  const options = input({
    massRule: 'consistent',
    formulation: 'equilibrated',
    endPlasticity: limits(1),
  });
  const d = createSpatialBeam(options),
    s = createSparseSpatialBeam(options);
  for (const m of [d, s]) m.load[6] = 9;
  solveSpatialBeam(d, exact);
  solveSparseSpatialBeam(s, exact);
  close(d.plasticHistory, s.plasticHistory, 1e-10);
  expect(s.plasticHistory.some((x) => x > 0)).toBe(true);
  for (const m of [d, s]) m.load.set([-14, 2, 0, 0.03], 6);
  const before = spatialBeamCheckpoint(s);
  expect(() => stepSparseSpatialBeam(s, 0.05, { maxIterations: 1 })).toThrow();
  expect(spatialBeamCheckpoint(s)).toEqual(before);
  expect(() => stepAdaptive(s, 0.05, { maxAttempts: 1, relativeTolerance: 1e-10 })).toThrow();
  expect(spatialBeamCheckpoint(s)).toEqual(before);
  stepSpatialBeam(d, 0.002, exact);
  for (const format of ['json', 'yaml'] as const) {
    const loaded = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...options, checkpoint: before } },
        format
      ),
      format
    );
    if (loaded.type !== 'sparse-spatial-beam') throw Error(loaded.type);
    stepSparseSpatialBeam(loaded, 0.002, exact);
    close(loaded.velocity, d.velocity, 1e-8);
    close(loaded.plasticHistory, d.plasticHistory);
  }
}, 30000);

it('rejects incomplete and invalid plastic sections and mismatched material history', () => {
  for (const f of [
    { plasticity: undefined, endPlasticity: limits() },
    { plasticity: undefined, historyRule: 'converged' as const },
    { endPlasticity: { yield: [0, 1, 2, 3, 4, 5] } },
    { plasticity: { yield: [1, 2] } },
    { endPlasticity: { hardening: [1, 2, 3, 4, 5, -1] } },
  ])
    expect(() => createSpatialBeam(input(f as Partial<FpmSpatialElement>))).toThrow();
  const m = createSpatialBeam(input());
  const checkpoint = spatialBeamCheckpoint(m);
  expect(() => createSpatialBeam({ ...input({ endPlasticity: limits(1) }), checkpoint })).toThrow(
    /checkpoint/
  );
  m.plasticHistory[0] = 0.01;
  expect(() => spatialBeamResponse(m)).toThrow();
});
