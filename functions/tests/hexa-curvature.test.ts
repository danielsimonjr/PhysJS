import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  structureModes,
  sparseStructureModes,
  solveStatic,
  solveSparseStatic,
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  stepSolid,
  stepSparseSolid,
  solveSolid,
  solveSparseSolid,
  hexaPoint,
  hexaFaceForces,
  hexaCurvature,
  hexaVolume,
  hexaStressAt,
  solidStressAt,
  createPlastic,
  createSparsePlastic,
  plasticResponse,
  sparsePlasticResponse,
  createFinitePlastic,
  finitePlasticResponse,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type HexaElement,
  type SolidOptions,
  type FinitePlasticOptions,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-curvature-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
const fields = read('fields');
const brick: HexaElement = {
  type: 'hexa',
  nodes: [0, 1, 2, 3, 4, 5, 6, 7],
  young: 2700,
  poisson: 0.24,
  density: 2.7,
  curvature: true,
};
const cube = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const fixed = cube.map((position) => ({ position, fixed: [true, true, true] }));
const close = (a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
};
const mul = (K: readonly (readonly number[])[], v: ArrayLike<number>) =>
  K.map((row) => row.reduce((s, x, j) => s + x * v[j]!, 0));
const dot = (x: ArrayLike<number>, y: ArrayLike<number>) =>
  Array.from(x).reduce((s, v, i) => s + v * y[i]!, 0);
function options(shape: number): SolidOptions {
  const nodes = fields
    .filter((r) => r[0] === shape && !r[1] && r[2]! < 8)
    .map((r) => ({
      position: r.slice(3, 6),
      fixed: Array<boolean>(3).fill([0, 3, 4, 7].includes(r[2]!)),
    }));
  return { nodes, elements: [brick], material: 'stvk' };
}
const motionTol = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };

it('matches native ChElementHexaANCF_3813_9 resistance, inertia, gravity and the derivative of native forces in all 33 coordinates', () => {
  expect(fields).toHaveLength(88);
  const dir = Array.from({ length: 33 }, (_, i) => Math.cos(0.193 * (i + 1)));
  for (const shape of [1, 2]) {
    const o = { ...options(shape), gravity: [0.21, -0.52, -0.73] };
    const d = createSolid(o),
      s = createSparseSolid(o);
    for (let p = 0; p < 4; p++) {
      const rows = fields.filter((r) => r[0] === shape && r[1] === p);
      const values = (i: number) => rows.flatMap((r) => r.slice(i, i + 3));
      const u = Float64Array.from(values(6));
      const a = solidResponse(d, u),
        b = sparseSolidResponse(s, u);
      close(a.internal, values(9), 2e-12);
      close(b.internal, a.internal);
      close(d.massMatrix!.matvec(dir), values(15), 1e-14);
      close(s.load, values(18), 1e-14);
      const K = b.tangent.matvec(dir);
      close(K, mul(a.tangent, dir));
      close(K, values(21), 2e-6); // centered differences of the native force
      if (shape === 1 || p < 2) close(K, values(12), 2e-11);
      else {
        // Chrono 10 rotates the geometric term differently on a rotated reference cell.
        const raw = values(12);
        expect(Math.max(...K.map((x, i) => Math.abs(x - raw[i]!)))).toBeGreaterThan(1);
      }
      if (p < 2) expect(Math.abs(a.elastic)).toBeLessThan(1e-23);
      if (p === 3) {
        const prior = fields
          .filter((r) => r[0] === shape && r[1] === 2)
          .flatMap((r) => r.slice(6, 9));
        expect(a.elastic).toBeCloseTo(solidResponse(d, Float64Array.from(prior)).elastic, 10);
        const position = d.rest.map((v, i) => v + u[i]!);
        const force = [0, 0, 0],
          moment = [0, 0, 0];
        for (let i = 0; i < 33; i += 3)
          for (let j = 0; j < 3; j++) {
            if (i < 24) force[j]! += a.internal[i + j]!;
            const x = i + ((j + 1) % 3),
              y = i + ((j + 2) % 3);
            moment[j]! += position[x]! * a.internal[y]! - position[y]! * a.internal[x]!;
          }
        close(force, [0, 0, 0], 1e-11);
        close(moment, [0, 0, 0], 1e-11);
      }
    }
  }
}, 30000);

it('replays the free curvature node and tip of a rotated native brick under a reversing load, including JSON and YAML', () => {
  const o = options(2);
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'solid', options: o }, 'json'),
    'json'
  );
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-solid', options: o }, 'yaml'),
    'yaml'
  );
  if (d.type !== 'solid' || s.type !== 'sparse-solid') throw Error('Scenario mismatch');
  const state = hexaCurvature(s, 0);
  expect(state.offset).toBe(24);
  expect(s.free).toHaveLength(21);
  const rows = read('motion');
  expect(rows).toHaveLength(96);
  for (let step = 1; step <= 32; step++) {
    const a = step <= 9 ? 1 : step <= 14 ? 0 : step <= 23 ? -1 : 0;
    for (const i of [1, 2, 5, 6])
      d.load.set(
        [0.24 - 0.09 * cube[i]![2]!, -0.11 + 0.12 * cube[i]![1]!, 0.27 - 0.035 * i].map(
          (v) => v * a
        ),
        3 * i
      );
    s.load.set(d.load);
    stepSolid(d, 0.003, motionTol);
    stepSparseSolid(s, 0.003, motionTol);
    close(s.displacement, d.displacement);
    close(s.velocity, d.velocity, 1e-8);
    close(s.reaction, d.reaction, 1e-8);
    for (const r of rows.filter((v) => v[1] === step)) {
      const i = r[2]!;
      const mode = i === 8 ? state.rr : i === 10 ? state.tt : undefined;
      close(mode?.value ?? s.displacement.slice(3 * i, 3 * i + 3), r.slice(6, 9), 2e-10);
      close(mode?.rate ?? s.velocity.slice(3 * i, 3 * i + 3), r.slice(9), 1e-8);
    }
  }
  const saved = [s.time, s.displacement.slice(), s.velocity.slice(), s.reaction.slice()];
  s.load[18] = 500;
  expect(() => stepSparseSolid(s, 0.1, { maxIterations: 1 })).toThrow();
  expect([s.time, s.displacement, s.velocity, s.reaction]).toEqual(saved);
}, 30000);

it('reproduces an end-moment bending field and relieves shear locking in single and multi-cell beams', () => {
  const E = 2700,
    k = 0.01,
    b = 0.2,
    h = 0.1;
  for (const n of [1, 2, 4]) {
    const nodes = Array.from({ length: n + 1 }, (_, i) =>
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([y, z]) => ({ position: [i / n, (y! * b) / 2, (z! * h) / 2], fixed: [!i, !i, !i] }))
    ).flat();
    for (const curvature of [false, true]) {
      const elements = Array.from({ length: n }, (_, i) => ({
        ...brick,
        nodes: [0, 4, 5, 1, 2, 6, 7, 3].map((x) => x + 4 * i),
        poisson: 0,
        curvature,
      }));
      const d = createStructure({ nodes, elements }),
        s = createSparseStructure({ nodes, elements });
      const id = n - 1,
        cell = s.elements[id]!,
        f = hexaFaceForces(s, id, 1, (p) => [-E * k * p[2]!, 0, 0]);
      for (const [a, j] of cell.nodes.entries())
        for (let t = 0; t < 3; t++) s.load[3 * j + t]! += f[3 * a + t]!;
      d.load.set(s.load);
      solveStatic(d);
      solveSparseStatic(s, {
        relativeTolerance: 1e-12,
        absoluteTolerance: 1e-13,
        maxIterations: 500,
      });
      close(s.displacement, d.displacement, 2e-9);
      const value = hexaPoint(s, id, [1, 0, 0]).displacement[2]!;
      expect(value / (k / 2)).toBeCloseTo(curvature ? 1 : 1 / (1 + 0.5 / (n * h) ** 2), 8);
      if (!curvature) continue;
      for (let j = 0; j < n; j++) {
        const at = hexaCurvature(s, j);
        expect(at.offset).toBe(3 * nodes.length + 9 * j);
        close(at.rr.value, [0, 0, k], 1e-9);
        const p = hexaPoint(s, j, [0.37, -0.69, 0.23]);
        const [x, , z] = p.rest;
        close(p.displacement, [-k * x! * z!, 0, 0.5 * k * x! ** 2]);
        const a = hexaStressAt(s, j, [0.37, -0.69, 0.23]);
        close(a.stress[0]!, [-E * k * z!, 0, 0], 1e-8);
      }
    }
  }
}, 30000);

it('matches exact generalized inertia, gravity, face work and the axial internal mode', () => {
  const only = Array<boolean>(9).fill(true);
  only[0] = false;
  const o = {
    nodes: fixed,
    elements: [{ ...brick, poisson: 0, curvature: { fixed: only } }],
    gravity: [0, 0, -1],
  };
  const d = createStructure(o),
    s = createSparseStructure(o);
  const rho = brick.density;
  expect(d.mass.reduce((a, b) => a + b, 0)).toBeCloseTo(rho, 13);
  expect(d.massMatrix!.get(24, 24)).toBeCloseTo(rho / 120, 14);
  expect(d.massMatrix!.get(24, 27)).toBeCloseTo(rho / 144, 14);
  expect(d.massMatrix!.get(24, 0)).toBeCloseTo(-rho / 96, 14);
  expect(d.massMatrix!.get(24, 1)).toBe(0);
  const state = hexaCurvature(s, 0);
  close(state.rr.load, [0, 0, rho / 12]);
  const traction = hexaFaceForces(s, 0, 5, [12, 0, 0]);
  expect(traction).toHaveLength(33);
  close(traction.slice(24), [-1, 0, 0, -1, 0, 0, 0, 0, 0]);
  const w = Math.sqrt((10 * brick.young) / rho);
  expect(structureModes(d)[0]!.frequency).toBeCloseTo(w / (2 * Math.PI), 10);
  expect(sparseStructureModes(s, 1).modes[0]!.frequency).toBeCloseTo(w / (2 * Math.PI), 10);
  state.rr.load[0] = 3;
  solveSparseStatic(s);
  expect(state.rr.value[0]).toBeCloseTo((3 * 12) / brick.young, 13);
  expect(state.tt.reaction[2]).toBeCloseTo(-rho / 12, 13);
  state.ss.rate[1] = 0.1;
  expect(hexaPoint(s, 0, [0, 0, 0]).velocity[1]).toBeCloseTo(-0.1 / 8, 13);
});

it('solves the analytically integrated curvature equilibrium and backward Euler equation', () => {
  const k = 0.3,
    h = 0.01,
    E = brick.young;
  const B = E * k * (1 / 12 + (k * k) / 288);
  const o = {
    nodes: fixed,
    elements: [
      {
        ...brick,
        poisson: 0,
        curvature: {
          fixed: [false, ...Array<boolean>(8).fill(true)],
          load: [B, 0, 0, 0, 0, 0, 0, 0, 0],
        },
      },
    ],
    material: 'stvk' as const,
  };
  const d = createSolid(o),
    s = createSparseSolid(o);
  solveSolid(d, motionTol);
  solveSparseSolid(s, motionTol);
  close(d.displacement, s.displacement);
  expect(hexaCurvature(s, 0).rr.value[0]).toBeCloseTo(k, 11);
  expect(solidStressAt(s, 0, [0.8, 0, 0]).deformation[0]![0]).toBeCloseTo(1 + 0.4 * k, 11);
  s.displacement.fill(0);
  s.load[24]! += (brick.density * k) / (120 * h * h);
  stepSparseSolid(s, h, motionTol);
  expect(hexaCurvature(s, 0).rr.value[0]).toBeCloseTo(k, 11);
  expect(s.velocity[24]).toBeCloseTo(k / h, 10);
}, 30000);

it('integrates the full tricubic current determinant and rejects a fold hidden from grid and Gauss points', () => {
  const s = createSolid({ nodes: fixed, elements: [brick] });
  function trial(fold: boolean) {
    const u = Float64Array.from(
      cube
        .flatMap(([x, y, z]) => {
          const r = 2 * x! - 1;
          return fold
            ? [0, (-r * y!) / 0.65, (-r * z!) / 0.83]
            : [0, (-r * y!) / 0.7 - 0.2 * z!, (-r * z!) / 0.7 + 0.2 * y!];
        })
        .concat([0.4, 0, 0, 0, 0, 0, 0, 0, 0])
    );
    return u;
  }
  // J = (1 + 0.2r)(1 − r/0.65)(1 − r/0.83), negative at 0.7 only between samples.
  expect(() => hexaVolume(s, 0, trial(true))).toThrow(/hexahedron/);
  expect(() => solidResponse(s, trial(true))).toThrow(/hexahedron/);
  // J = (1 + 0.2r)((1 − r/0.7)² + 0.04) stays positive.
  expect(hexaVolume(s, 0, trial(false))).toBeCloseTo(1.04 + (1 / 0.49 - 0.4 / 0.7) / 3, 11);
});

it('checks pointwise, element-frame and hyperelastic tangents under simultaneous translation and changing curvature', () => {
  const u = Float64Array.from(
    fields.filter((r) => r[0] === 1 && r[1] === 3).flatMap((r) => r.slice(6, 9))
  );
  const v = Array.from(u, (_, i) => Math.cos(0.26 * (i + 1)));
  const shifted = u.map((x, i) => (i < 24 ? x + [2, -3, 0.5][i % 3]! : x));
  const base = options(1);
  const cases: SolidOptions[] = [
    { ...base, material: 'neo-hookean' },
    { ...base, material: 'corotational' },
    { ...base, material: 'corotational', corotation: 'chrono-10' },
  ];
  for (const o of cases) {
    const s = createSolid(o);
    const a = solidResponse(s, u);
    close(solidResponse(s, shifted).internal, a.internal, 2e-11);
    const trial = (h: number) =>
      solidResponse(
        s,
        u.map((x, i) => x + h * v[i]!)
      );
    const h = 1e-6,
      p = trial(h),
      m = trial(-h);
    const fd = p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h));
    close(mul(a.tangent, v), fd, 2e-6);
    if (o.corotation !== 'chrono-10')
      expect(dot(v, a.internal)).toBeCloseTo((p.elastic - m.elastic) / (2 * h), 5);
  }
}, 30000);

it('replays all 33 generalized forces from a nonuniform native plastic reversal and rolls back internal histories on failure', () => {
  const rows = read('plastic');
  expect(rows.length).toBe(110);
  const options: FinitePlasticOptions = {
    nodes: fixed,
    forceVolume: 'current',
    elements: [
      {
        ...brick,
        curvature: { fixed: Array(9).fill(true) },
        young: 1000,
        density: 1,
        poisson: 0.25,
        yieldStress: 40,
        hardening: 100,
        druckerPrager: {
          frictionAngle: Math.PI / 6,
          dilationAngle: Math.PI / 20,
          calibration: 'tension',
        },
      },
    ],
  };
  const d = createFinitePlastic(options);
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-finite-plastic', options }, 'yaml'),
    'yaml'
  );
  if (s.type !== 'sparse-finite-plastic') throw Error(s.type);
  for (let i = 0; i < rows.length; i += 11) {
    const data = rows.slice(i, i + 11);
    const u = Float64Array.from(data.flatMap((r) => r.slice(6, 9)));
    if (i === 22) {
      const a = finitePlasticResponse(d, u);
      const dir = Array.from(u, (_, i) => Math.sin(0.29 * (i + 1)));
      const trial = (h: number) =>
        finitePlasticResponse(
          d,
          u.map((v, j) => v + h * dir[j]!)
        );
      const h = 1e-6,
        p = trial(h),
        m = trial(-h);
      close(
        mul(a.tangent, dir),
        p.internal.map((x, j) => (x - m.internal[j]!) / (2 * h)),
        1e-5
      );
      const moved = u.map((x, j) => (j < 24 ? x + 0.71 : x));
      close(finitePlasticResponse(d, moved).internal, a.internal, 1e-11);
    }
    d.prescribed.set(u);
    s.prescribed.set(u);
    solveFinitePlastic(d);
    solveSparseFinitePlastic(s);
    close(
      d.reaction,
      data.flatMap((r) => r.slice(9)),
      2e-12
    );
    close(s.reaction, d.reaction);
    expect(s.history).toEqual(d.history);
    if (i === 33) {
      const old = structuredClone(s.history);
      const trial = s.prescribed.slice();
      trial.fill(0);
      s.prescribed.set(trial);
      expect(() => stepAdaptive(s, 0.005, { maxAttempts: 1, initialStep: 0.001 })).toThrow(
        AdaptiveStepError
      );
      expect(s.history).toEqual(old);
      expect(s.displacement).toEqual(u);
      expect(s.time).toBe(0);
    }
  }
}, 30000);

it('uses curvature gradients and independent histories in small-strain plasticity', () => {
  const o = { nodes: fixed, elements: [{ ...brick, poisson: 0, yieldStress: 18, hardening: 120 }] };
  const d = createPlastic(o),
    s = createSparsePlastic(o);
  const u = new Float64Array(33);
  u[24] = 0.076;
  const a = plasticResponse(d, u),
    b = sparsePlasticResponse(s, u);
  const e = b.elements[0]!;
  if (e.type !== 'hexa') throw Error(e.type);
  expect(e.points?.length).toBe(8);
  expect(e.equivalentPlasticStrain).toBe(0);
  const strain = 0.076 / (2 * Math.sqrt(3));
  for (const q of e.points!)
    expect(q.equivalentPlasticStrain).toBeCloseTo((2700 * strain - 18) / (1.5 * 2700 + 120), 12);
  close(b.internal, a.internal);
  const shifted = u.map((v, i) => (i < 24 ? v + 4 : v));
  close(sparsePlasticResponse(s, shifted).internal, b.internal);
  const v = Array.from(u, (_, i) => Math.sin(i + 0.3));
  const trial = (h: number) =>
    plasticResponse(
      d,
      u.map((x, i) => x + h * v[i]!)
    );
  const h = 1e-6,
    p = trial(h),
    m = trial(-h);
  close(
    b.tangent.matvec(v),
    p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h)),
    1e-5
  );
}, 30000);

it('prevents unresolved curvature inputs, warped reference patches or incompatible mass rules', () => {
  const create = (curvature: unknown) =>
    createSparseStructure({ nodes: fixed, elements: [{ ...brick, curvature } as HexaElement] });
  for (const bad of [
    'true',
    null,
    0,
    { fixed: [false] },
    { fixed: Array(9).fill(0) },
    { load: [1] },
    { load: Array(9).fill(NaN) },
    { bogus: 3 },
  ])
    expect(() => create(bad)).toThrow();
  expect(() => hexaCurvature(create(false), 0)).toThrow(/curvature/);
  expect(() => createSolid({ nodes: fixed, elements: [brick], massModel: 'lumped' })).toThrow(
    /consistent/
  );
  const nodes = fixed.map(({ position }, i) => ({ position: i === 7 ? [0, 1, 1.1] : position }));
  expect(() => createStructure({ nodes, elements: [brick] })).toThrow(/affine/);
  expect(createStructure({ nodes, elements: [{ ...brick, curvature: false }] }).rest.length).toBe(
    24
  );
});
