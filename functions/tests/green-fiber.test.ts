import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  cosseratFiberSectionResponse as point,
  cosseratFiberProperties,
  createSpatialBeam,
  createSparseSpatialBeam,
  spatialBeamCheckpoint,
  spatialBeamSection,
  spatialBeamResponse,
  restoreSpatialBeam,
  solveSpatialBeam,
  solveSparseSpatialBeam,
  stepSparseSpatialBeam,
  stepSpatialBeam,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type CosseratFiberSection,
  type CosseratFiberResponse,
  type SpatialBeamInput,
} from '../src/index';

const read = (name: string) =>
  readFileSync(new URL('fixtures/chrono-green-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const E = 62500,
  G = 31250,
  A = 0.0128;
const base: CosseratFiberSection = {
  vertices: [
    [-0.08, -0.04],
    [0.08, -0.04],
    [0.08, 0.04],
    [-0.08, 0.04],
  ],
  triangles: [
    [0, 1, 2],
    [0, 2, 3],
  ],
  materials: [{ young: E, shear: G }],
  strainMeasure: 'green-lagrange',
};
const plastic = (hard = 1): CosseratFiberSection => ({
  ...base,
  materials: [
    { young: E, shear: G, yield: 3000, hardening: hard * 7500, kinematicHardening: hard * 3750 },
  ],
});
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(tol);
};
const zero = Array<number>(6).fill(0);
const exact = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };

it('matches section resultants integrated from native ANCF stresses and their independent numerical derivatives', () => {
  const rows = read('sections');
  expect(rows).toHaveLength(8);
  for (const r of rows) {
    const p = point(base, r.slice(1, 7));
    expect(p.fibers).toHaveLength(12);
    close(p.stress, r.slice(7, 13), 1e-11);
    close(p.tangentMatrix.flat(), r.slice(19), 3e-8);
  }
});
it('matches Green strain from Chrono ANCF and second Piola stress and history from the native axial return map', () => {
  const rows = read('yield');
  expect(rows).toHaveLength(44);
  for (const i of [0, 1]) {
    const section = { ...plastic(i), quadrature: 3 as const };
    let p: CosseratFiberResponse | undefined;
    for (const row of rows.filter((r) => r[0] === i)) {
      p = point(section, row.slice(5, 11), p);
      const f = p.fibers[row[1]!]!;
      close(
        [f.y, f.z, f.strain[0]!, f.plasticStrain, f.accumulated],
        [row[2]!, row[3]!, row[11]!, row[13]!, row[14]!],
        2e-14
      );
      expect(f.stress[0]).toBeCloseTo(row[12]!, 9);
    }
  }
});
it('uses first Piola traction and material and geometric stiffness consistently for extension, shear and twist', () => {
  const e = 0.21,
    s = 0.25;
  const q = point(base, [e, s, 0, 0, 0, 0]),
    E11 = e + 0.5 * (e * e + s * s),
    S = E * E11;
  const f = q.fibers[0]!;
  close(f.gradient!, [1 + e, s, 0]);
  close(f.stress, [S, G * s, 0]);
  close(f.firstPiola!, [(1 + e) * S, (S + G) * s, 0]);
  close(q.stress, [A * (1 + e) * S, A * (S + G) * s, 0, 0, 0, 0]);
  expect(q.elastic).toBeCloseTo(0.5 * A * (E * E11 ** 2 + G * s * s), 11);
  expect(q.shearElastic).toBeCloseTo(0.5 * A * G * s * s, 11);
  expect(q.tangentMatrix[0]![1]).toBeCloseTo(A * E * (1 + e) * s, 11);
  expect(q.tangentMatrix[2]![2]).toBeCloseTo(A * (G + S), 11);
  const t = 3.4,
    J = (A * (0.08 ** 2 + 0.04 ** 2)) / 3,
    J4 = A * ((0.08 ** 4 + 0.04 ** 4) / 5 + (2 * 0.08 ** 2 * 0.04 ** 2) / 9);
  const r = point(base, [0, 0, 0, t, 0, 0]);
  close(r.stress, [0.5 * E * J * t ** 2, 0, 0, G * J * t + 0.5 * E * J4 * t ** 3, 0, 0]);
  expect(r.elastic).toBeCloseTo(0.5 * G * J * t ** 2 + 0.125 * E * J4 * t ** 4, 11);
  const engineering = point({ ...base, strainMeasure: 'engineering' }, [0, 0, 0, t, 0, 0]);
  expect(engineering.stress[0]).toBe(0);
  expect(engineering.fibers).toHaveLength(6);
  close(
    point({ ...base, strainMeasure: 'engineering' }, zero).tangentMatrix.flat(),
    point(base, zero).tangentMatrix.flat()
  );
});
it('integrates graded material response under refinement and differentiates partially yielded sections', () => {
  const material = (v: readonly number[]) => ({
    young: E * (1 + 3 * v[0]! - 2 * v[1]!),
    shear: G * (1 - v[1]!),
  });
  const graded = { ...base, materials: base.vertices.map(material) };
  const verts = [...base.vertices, [0, 0]];
  const refined = {
    ...base,
    vertices: verts,
    materials: verts.map(material),
    triangles: [
      [0, 1, 4],
      [1, 2, 4],
      [2, 3, 4],
      [3, 0, 4],
    ],
  };
  const d = [0.032, 0.03, -0.09, 1.4, 0.75, -0.82];
  const p = point(graded, d),
    q = point(refined, d);
  expect(p.fibers).toHaveLength(14);
  close(p.stress, q.stress);
  close(p.tangentMatrix.flat(), q.tangentMatrix.flat());
  for (const section of [graded, plastic(), plastic(0)]) {
    const state = point(section, d);
    if (section !== graded) {
      expect(state.increment.some((x) => x > 0)).toBe(true);
      expect(state.increment.some((x) => x === 0)).toBe(true);
    }
    for (let j = 0; j < 6; j++) {
      const h = 2e-6;
      const at = (a: number) =>
        point(
          section,
          d.map((v, i) => v + (i === j ? a : 0))
        );
      const a = at(h),
        b = at(-h);
      const work = (s: CosseratFiberResponse) => s.elastic + s.hardening + s.dissipated;
      expect((work(a) - work(b)) / (2 * h)).toBeCloseTo(state.stress[j]!, 6);
      close(
        a.stress.map((v, i) => (v - b.stress[i]!) / (2 * h)),
        state.tangentMatrix[j]!,
        1e-7
      );
    }
  }
});
const mat = {
  up: [0, 1, 0],
  young: 1000,
  shear: 400,
  density: 1.25,
  area: 0.8,
  iy: 0.001,
  iz: 0.002,
  torsion: 0.003,
};
function model(degree: 1 | 2, section: CosseratFiberSection = base): SpatialBeamInput {
  const nodes = Array.from({ length: degree + 1 }, (_, i) => ({
    position: [i / degree, 0, 0],
    fixed: Array<boolean>(6).fill(!i),
  }));
  return {
    nodes,
    rotaryRule: 'chrono-10',
    elements: [
      {
        ...mat,
        nodes: nodes.map((_, i) => i),
        cosserat: {
          momentRule: 'average',
          fiberSection: section,
          ...(degree === 2 && { spline: { degree, rotationRule: 'span-log', massRule: 'equal' } }),
        },
      },
    ],
  };
}
it('tracks ChElementBeamIGA driven by the native ANCF stress adapter in a pulse, reversal and release', () => {
  const rows = read('motion');
  expect(rows).toHaveLength(10);
  for (const degree of [1, 2] as const) {
    const opts = model(degree),
      s = degree === 1 ? createSpatialBeam(opts) : createSparseSpatialBeam(opts);
    for (const r of rows.filter((r) => r[0] === degree)) {
      const factor = r[4]!;
      s.load.set(
        (r[2] ? [45, -4, 3] : [70, 0, 0]).map((x) => factor * x),
        6 * degree
      );
      s.localTorque.set(
        (r[2] ? [0.15, -0.08, 0.13] : [0, 0, 0]).map((x) => factor * x),
        3 * degree
      );
      const steps = r[3]! - Math.round(s.time / 0.004);
      if (s.type === 'spatial-beam') stepSpatialBeam(s, 0.004 * steps, { ...exact, steps });
      else stepSparseSpatialBeam(s, 0.004 * steps, { ...exact, steps });
      close(s.displacement.slice(-3), r.slice(5, 8), 4e-11);
      close(s.rotation.slice(-4), r.slice(8, 12), 3e-10);
      close(s.velocity.slice(-6, -3), r.slice(12, 15), 1e-9);
      close(s.velocity.slice(-3), r.slice(15), 2e-8);
    }
  }
}, 30000);
it('preserves permanent extension on unloading with the finite law in midpoint and spline equilibrium', () => {
  const stretch = 1.15,
    green = 0.5 * (stretch * stretch - 1);
  const p = (E * green - 3000) / (E + 7500 + 3750),
    S = E * (green - p),
    force = A * stretch * S;
  for (const n of [1, 2] as const) {
    const opts = model(n, plastic());
    const s = createSparseSpatialBeam({
      ...opts,
      nodes: opts.nodes.map((node, i) => ({ ...node, fixed: [!i, true, true, true, true, true] })),
    });
    s.load[6 * n] = force;
    solveSparseSpatialBeam(s, { ...exact, steps: 4 });
    expect(s.displacement.at(-3)).toBeCloseTo(stretch - 1, 10);
    expect(s.reaction[0]).toBeCloseTo(-force, 9);
    close(s.plasticHistory, new Float64Array(s.plasticHistory.length).fill(p));
    s.load[6 * n] = 0;
    solveSparseSpatialBeam(s, { ...exact, steps: 3 });
    expect(S).toBeGreaterThan(3000);
    expect(s.displacement.at(-3)).toBeCloseTo(Math.sqrt(1 + 2 * p) - 1, 10);
    const t = s.elements[0]!.spline?.stations[0]?.t ?? 0.5;
    const state = spatialBeamSection(s, 0, t);
    close(state.force, [0, 0, 0], 1e-8);
    expect(state.cosserat!.dissipation).toBeCloseTo(A * 3000 * p, 9);
  }
});
it('keeps an initially curved material stress-free and differentiates the varying reference volume at both stations', () => {
  const coords = [
    [0, 0, 0],
    [0.5, 0.12, 0],
    [1, 0, 0],
  ];
  const opts: SpatialBeamInput = {
    nodes: coords.map((position) => ({ position })),
    elements: [
      {
        ...mat,
        nodes: [0, 1, 2],
        cosserat: {
          fiberSection: base,
          spline: {
            degree: 2,
            referenceRotations: [0.45, 0, -0.45].map((a) => [
              Math.cos(a / 2),
              0,
              0,
              Math.sin(a / 2),
            ]),
          },
        },
      },
    ],
  };
  const s = createSpatialBeam(opts);
  expect(spatialBeamResponse(s).elastic).toBeLessThan(1e-22);
  s.displacement.set([0.02, 0.1, 0.03], 3);
  s.displacement.set([0.15, -0.02, -0.05], 6);
  const r = spatialBeamResponse(s);
  for (const station of s.elements[0]!.spline!.stations) {
    const section = spatialBeamSection(s, 0, station.t);
    const fibers = section.cosserat!.fibers!;
    const volumes = fibers.map((f) => f.referenceJacobian!);
    expect(Math.max(...volumes) - Math.min(...volumes)).toBeGreaterThan(0.1);
    expect(section.shearDensity).toBeCloseTo(
      fibers.reduce(
        (v, f) =>
          v + 0.5 * f.area * f.referenceJacobian! * G * (f.strain[1]! ** 2 + f.strain[2]! ** 2),
        0
      ),
      11
    );
  }
  const h = 1e-6;
  for (const j of [0, 3, 7]) {
    const at = (delta: number) =>
      spatialBeamResponse(
        s,
        s.displacement.map((x, i) => (i === j ? x + delta : x))
      );
    const a = at(h),
      b = at(-h),
      k = 6 * Math.floor(j / 3) + (j % 3);
    expect((a.elastic - b.elastic) / (2 * h)).toBeCloseTo(r.internal[k]!, 6);
    close(
      a.internal.map((x, i) => (x - b.internal[i]!) / (2 * h)),
      r.tangent.map((row) => row[k]!),
      5e-7
    );
  }
  const invalid = { ...base, vertices: base.vertices.map(([y, z]) => [20 * y!, z!]) };
  const e = opts.elements[0]!;
  if (!('cosserat' in e)) throw new Error('Expected a Cosserat beam');
  expect(() =>
    createSpatialBeam({
      ...opts,
      elements: [{ ...e, cosserat: { ...e.cosserat, fiberSection: invalid } }],
    })
  ).toThrow(/inverted fiber reference/);
});
it('validates finite history, detects a corner inversion missed by interior points and rolls back failed loading paths', () => {
  const section = plastic();
  expect(() => point({ ...base, strainMeasure: 'linear' as 'engineering' }, zero)).toThrow(
    /strainMeasure/
  );
  expect(() => point(base, [-0.25, 0, 0, 0, 0, 10])).toThrow(/inverted fiber/);
  const data = cosseratFiberProperties(section, 78.125);
  const opts = {
    nodes: [0, 1].map((x) => ({ position: [x, 0, 0], fixed: Array<boolean>(6).fill(true) })),
    elements: [{ ...data, nodes: [0, 1], up: [0, 1, 0] }],
  };
  const m = createSpatialBeam(opts);
  m.prescribed[6] = 0.1;
  solveSpatialBeam(m);
  const saved = spatialBeamCheckpoint(m);
  for (const format of ['json', 'yaml'] as const) {
    const s = loadContinuum(
      serializeContinuum(
        { version: 1, type: 'sparse-spatial-beam', options: { ...opts, checkpoint: saved } },
        format
      ),
      format
    );
    if (s.type !== 'sparse-spatial-beam') throw new Error('Unexpected model type');
    expect(spatialBeamCheckpoint(s)).toEqual(saved);
    const bad = Array.from(saved.plasticHistory);
    bad[0] = -0.51;
    bad[12] = 0.51;
    expect(() => restoreSpatialBeam(s, { ...saved, plasticHistory: bad })).toThrow(/fiber history/);
    s.prescribed[6] = -1.2;
    const rejected = spatialBeamCheckpoint(s);
    expect(() => solveSparseSpatialBeam(s, { steps: 3 })).toThrow();
    expect(spatialBeamCheckpoint(s)).toEqual(rejected);
    s.prescribed[6] = -0.1;
    const trial = spatialBeamCheckpoint(s);
    expect(() => stepAdaptive(s, 0.002, { maxStep: 0.001, maxAttempts: 1 })).toThrow();
    expect(spatialBeamCheckpoint(s)).toEqual(trial);
    stepAdaptive(s, 0.002, { maxStep: 0.001, strainTolerance: 1, relativeTolerance: 0.1 });
    expect(s.plasticHistory[0]).toBeLessThan(0);
  }
}, 30000);
