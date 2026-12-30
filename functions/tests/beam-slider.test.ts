import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createSpatialBeam,
  createSparseSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSpatialBeam,
  stepSparseSpatialBeam,
  spatialBeamResponse,
  spatialBeamSlider,
  setSpatialBeamSlider,
  spatialBeamCheckpoint,
  restoreSpatialBeam,
  serializeContinuum,
  loadContinuum,
  stepAdaptive,
  type SpatialBeamInput,
  type SpatialBeamSlider,
  type SpatialBeam,
  type SparseSpatialBeam,
} from '../src/index';
const reference = readFileSync(new URL('fixtures/chrono-beam-slider.csv', import.meta.url), 'utf8')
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
function beam(
  degree = 2 as 2 | 3 | 4,
  n = 2,
  position = [0.4, 0, 0],
  rule: SpatialBeamSlider['rule'] = 'normal'
): SpatialBeamInput {
  const nodes = Array.from({ length: degree + n }, (_, j) => {
    let a = 0;
    for (let k = 1; k <= degree; k++) a += Math.max(0, Math.min(n, j + k - degree)) / n;
    return { position: [a / degree, 0, 0], fixed: Array<boolean>(6).fill(!j) };
  });
  const spline = {
    degree,
    ...(rule === 'chrono-10' && { rotationRule: 'span-log' as const, massRule: 'equal' as const }),
  };
  return {
    nodes,
    elements: [
      {
        ...mat,
        nodes: nodes.map((_, i) => i),
        cosserat: { spline, momentRule: rule === 'normal' ? 'variational' : 'average' },
      },
    ],
    sliders: [{ member: 0, position, rule }],
  };
}
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
};
const options = { absoluteTolerance: 2e-11, relativeTolerance: 1e-12 };
const sparse = { ...options, linear: { absoluteTolerance: 1e-15, relativeTolerance: 1e-12 } };
const sum = (v: readonly number[][]) => [0, 1, 2].map((k) => v.reduce((a, x) => a + x[k]!, 0));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const zero = [0, 0, 0];
function step(f: SpatialBeam | SparseSpatialBeam, h = 0.002) {
  if (f.type === 'spatial-beam') stepSpatialBeam(f, h, options);
  else stepSparseSpatialBeam(f, h, sparse);
}
it('compares sampled static reactions with Chrono linear statics on degree two to four splines', () => {
  const subset = reference.filter((r) => r[0] === 0);
  expect(subset).toHaveLength(12);
  for (const r of subset) {
    const f = createSpatialBeam(beam(r[1] as 2 | 3 | 4, r[2], [r[4]!, 0, 0], 'chrono-10'));
    const scale = 1e-4;
    f.load.set(
      r.slice(5, 8).map((x) => x * scale),
      f.load.length - 6
    );
    solveSpatialBeam(f, options);
    const g = spatialBeamSlider(f, 0);
    expect(g.parameter).toBeCloseTo(r[20]!, 12);
    close(
      f.displacement.slice(-3).map((x) => x / scale),
      r.slice(8, 11),
      2e-8
    );
    close(
      g.force.map((x) => x / scale),
      r.slice(14, 17),
      3e-7
    );
    close(
      g.reaction.map((x) => x / scale),
      r.slice(17, 20),
      3e-7
    );
  }
}, 30000);
it('matches native sampled handoffs and independently recovered momentum loads in both directions', () => {
  const subset = reference.filter((r) => r[0]! > 0 && r[0]! < 4);
  expect(subset).toHaveLength(25);
  let f: SpatialBeam | SparseSpatialBeam = createSpatialBeam(beam());
  for (const r of subset) {
    const x = [r[4]!, 0, 0];
    if (r[3] === 1) {
      const make = r[0] === 2 ? createSparseSpatialBeam : createSpatialBeam;
      f = make(beam(r[1] as 2 | 3, r[2], x, 'chrono-10'));
    }
    setSpatialBeamSlider(f, 0, x);
    f.load.set(r.slice(5, 8), f.load.length - 6);
    step(f);
    const g = spatialBeamSlider(f, 0);
    expect(g.parameter).toBeCloseTo(r[20]!, 12);
    close(f.displacement.slice(-3), r.slice(8, 11), 2e-10);
    close(f.velocity.slice(-6, -3), r.slice(11, 14), 2e-8);
    close(g.point, r.slice(21, 24), 2e-10);
    close(g.force, r.slice(25, 28), 1e-7);
    expect(r[28]!).toBeLessThan(3e-12);
    if (r[0] === 1 && r[3] === 1) {
      const short = reference.find((v) => v[0] === 4)!;
      close(short.slice(25, 28), r.slice(25, 28), 2e-12);
      // The reported native multiplier depends on the iteration cap.
      expect(Math.abs(r[15]! / short[15]!)).toBeCloseTo(10, 3);
      close(
        short.slice(14, 17).map((x) => x / short[24]!),
        g.force,
        5e-8
      );
    }
  }
}, 30000);
it('tracks a moving exact intersection across spans and recovers normal reactions and support work', () => {
  function run(p: number[]) {
    const f = createSpatialBeam(beam(2, 2));
    setSpatialBeamSlider(f, 0, p);
    solveSpatialBeam(f, { ...options, steps: 3 });
    return f;
  }
  const p = [0.635, 0.025, -0.011],
    f = run(p),
    g = spatialBeamSlider(f, 0);
  close(g.point, p);
  expect(g.element).toBe(1);
  expect(Math.abs(g.parameter - p[0]!)).toBeGreaterThan(1e-5);
  expect(Math.abs(g.force[0]!)).toBeGreaterThan(0.001);
  expect(dot(g.force, g.tangent)).toBeCloseTo(0, 12);
  close(sum(g.forces), g.force);
  close(sum([g.reaction, g.force]), zero);
  close(sum([Array.from(f.reaction.slice(0, 3)), g.force]), zero);
  const d = 1e-6;
  const energy = (dx: number) => spatialBeamResponse(run([p[0]! + dx, p[1]!, p[2]!])).elastic;
  expect((energy(d) - energy(-d)) / (2 * d)).toBeCloseTo(g.force[0]!, 6);
}, 30000);
it('balances two independent supports including the effects of an oblique guide frame', () => {
  const base = beam(2, 3);
  const q = [Math.cos(0.2), 0, 0, Math.sin(0.2)];
  const f = createSparseSpatialBeam({
    ...base,
    sliders: [
      { member: 0, position: [0.27, 0, 0] },
      { member: 0, position: [0.72, 0, 0], rotation: q },
    ],
  });
  f.load.set([0.25, 0.7, -0.3], f.load.length - 6);
  solveSparseSpatialBeam(f, { ...sparse, steps: 2 });
  const a = spatialBeamSlider(f, 0),
    b = spatialBeamSlider(f, 1);
  close(a.offset, zero);
  close(b.offset, zero);
  close(sum([a.force, b.force, Array.from(f.reaction.slice(0, 3)), [0.25, 0.7, -0.3]]), zero, 2e-9);
  expect(dot(b.force, b.tangent)).toBeCloseTo(0, 11);
  const nodes = b.nodes.map((j) =>
    [0, 1, 2].map((k) => f.rest[3 * j + k]! + f.displacement[3 * j + k]! - b.point[k]!)
  );
  const moments = nodes.map((d, i) =>
    [0, 1, 2].map((k) => {
      const x = (k + 1) % 3,
        y = (k + 2) % 3;
      return d[x]! * b.forces[i]![y]! - d[y]! * b.forces[i]![x]!;
    })
  );
  close(sum(moments), zero);
}, 30000);
it('balances a free moving beam against guide impulse without constraining sliding motion', () => {
  const base = beam(2, 1);
  const f = createSpatialBeam({
    ...base,
    nodes: base.nodes.map((node) => ({ position: node.position })),
  });
  const speed = [0.2, 0.1, -0.05],
    dt = 0.004;
  for (let i = 0; i < 3; i++) f.velocity.set(speed, 6 * i);
  step(f, dt);
  const g = spatialBeamSlider(f, 0);
  close(g.offset, zero);
  const impulse = sum(
    [0, 1, 2].map((i) => speed.map((x, k) => f.mass[6 * i + k]! * (f.velocity[6 * i + k]! - x)))
  );
  close(
    impulse,
    g.force.map((x) => dt * x),
    1e-10
  );
  expect(Math.abs(g.force[1]!)).toBeGreaterThan(1);
  expect(g.parameter).toBeLessThan(0.4);
});
it('retains pending targets and accepted reactions on restart, failed solves and rejected adaptive steps', () => {
  const base = beam(2, 2);
  const f = createSpatialBeam(base);
  f.load.set([0, 0.07, 0.02], f.load.length - 6);
  step(f);
  setSpatialBeamSlider(f, 0, [0.62, 0, 0]);
  const checkpoint = spatialBeamCheckpoint(f);
  const before = spatialBeamSlider(f, 0);
  expect(() => stepSpatialBeam(f, 0.004, { maxIterations: 1, steps: 2, ...options })).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(checkpoint);
  expect(() =>
    stepAdaptive(f, 0.004, {
      maxAttempts: 1,
      relativeTolerance: 1e-13,
      displacementTolerance: 1e-15,
      velocityTolerance: 1e-15,
    })
  ).toThrow();
  expect(spatialBeamCheckpoint(f)).toEqual(checkpoint);
  step(f);
  for (const format of ['json', 'yaml'] as const) {
    const options = { ...base, checkpoint };
    const g = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-beam', options }, format),
      format
    );
    if (g.type !== 'sparse-spatial-beam') throw Error(g.type);
    expect(spatialBeamSlider(g, 0)).toEqual(before);
    step(g);
    close(g.displacement, f.displacement);
    close(g.velocity, f.velocity);
    close(spatialBeamSlider(g, 0).force, spatialBeamSlider(f, 0).force);
    const accepted = spatialBeamCheckpoint(g);
    expect(() => restoreSpatialBeam(g, { ...accepted, sliderMultipliers: [0, NaN] })).toThrow();
    expect(() => restoreSpatialBeam(g, { ...accepted, previousSlider: [1.2, 0, 0] })).toThrow();
    expect(spatialBeamCheckpoint(g)).toEqual(accepted);
  }
  setSpatialBeamSlider(f, 0, [0.45, 0, 0]);
  stepAdaptive(f, 0.0005, {
    method: 'backward-euler',
    maxStep: 0.00025,
    relativeTolerance: 0.1,
    displacementTolerance: 1,
    velocityTolerance: 1,
    angularVelocityTolerance: 1,
  });
  close(spatialBeamSlider(f, 0).point, [0.45, 0, 0]);
}, 30000);
it('rejects ambiguous geometry and invalid descriptors without changing accepted guide loads', () => {
  const base = beam(2, 1);
  const nodes = [base.nodes[0]!, { position: [1.2, 1, 0] }, base.nodes[2]!];
  for (const bad of [
    { member: 1 },
    { position: [1.2, 0, 0] },
    { rotation: [1, 1, 0, 0] },
    { position: [NaN, 0, 0] },
  ]) {
    expect(() =>
      createSpatialBeam({ ...base, sliders: [{ member: 0, position: [0.5, 0, 0], ...bad }] })
    ).toThrow();
  }
  expect(() =>
    createSpatialBeam({ ...base, nodes, sliders: [{ member: 0, position: [1.01, 0, 0] }] })
  ).toThrow(/Multiple/);
  const f = createSpatialBeam(base);
  expect(() => setSpatialBeamSlider(f, 1, [0, 0, 0])).toThrow();
  expect(() => setSpatialBeamSlider(f, 0, [NaN, 0, 0])).toThrow();
  setSpatialBeamSlider(f, 0, [1.15, 0, 0]);
  const snapshot = spatialBeamCheckpoint(f);
  expect(() => stepSpatialBeam(f, 0.03, { steps: 4 })).toThrow(/outside/);
  expect(spatialBeamCheckpoint(f)).toEqual(snapshot);
  expect(() =>
    stepAdaptive(createSpatialBeam(beam(2, 1, [0.4, 0, 0], 'chrono-10')), 0.002)
  ).toThrow(/fixed/);
});
