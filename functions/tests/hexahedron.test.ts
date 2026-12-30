import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  structureModes,
  sparseStructureModes,
  elementStress,
  solveStatic,
  solveSparseStatic,
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  solidStressAt,
  stepSparseSolid,
  stepSolid,
  solveSolid,
  solveSparseSolid,
  hexaPoint,
  hexaStressAt,
  hexaFaceForces,
  hexaVolume,
  createPlastic,
  createFinitePlastic,
  createSparseFinitePlastic,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  solvePlastic,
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
const read = (what: string) =>
  readFileSync(new URL('./fixtures/chrono-hexa-' + what + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((s) => s.split(',').map(Number));
const cells = read('nodes'),
  points = read('stress');
const corners = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
];
const brick: HexaElement = {
  type: 'hexa',
  nodes: [0, 1, 2, 3, 4, 5, 6, 7],
  young: 2700,
  poisson: 0.24,
  density: 2.7,
};
const step = { relativeTolerance: 1e-11, absoluteTolerance: 1e-11 };
function model(shape = 0) {
  const nodes = cells
    .filter((r) => r[0] === shape && !r[1])
    .map((r) => ({ position: r.slice(3, 6), fixed: Array<boolean>(3).fill(r[2]! < 4) }));
  return { nodes, elements: [brick] };
}
function native(shape = 0): SolidOptions {
  return { ...model(shape), material: 'corotational', corotation: 'chrono-10' };
}
function close(a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(eps);
}
const multiply = (A: number[][], x: number[]) =>
  A.map((row) => row.reduce((y, v, i) => y + v * x[i]!, 0));

it('matches ChElementHexaCorot_8 force, local stress, frame, lumped inertia and frozen stiffness on straight and distorted cells', () => {
  expect(cells.length).toBe(80);
  expect(points.length).toBe(40);
  const direction = Array.from({ length: 24 }, (_, i) => Math.sin(0.387 * (i + 1)));
  for (const shape of [0, 3]) {
    const s = createSparseSolid(native(shape)),
      d = createSolid(native(shape));
    for (const pose of [0, 1, 2, 3, 4]) {
      const rows = cells.filter((r) => r[0] === shape && r[1] === pose),
        p = points.filter((r) => r[0] === shape && r[1] === pose);
      const u = Float64Array.from(rows.flatMap((r) => r.slice(6, 9)));
      const r = solidResponse(d, u, { freezeRotation: true });
      const b = sparseSolidResponse(s, u, { freezeRotation: true });
      close(
        r.internal,
        rows.flatMap((x) => x.slice(9, 12)),
        2e-12
      );
      close(b.internal, r.internal);
      const K = rows.flatMap((x) => x.slice(12, 15));
      close(b.tangent.matvec(direction), K, 3e-12);
      close(multiply(r.tangent, direction), K, 3e-12);
      close(
        d.mass,
        rows.map((x) => x[15]!),
        1e-14
      );
      expect(d.elements[0]!.volume).toBeCloseTo(rows[0]![16]!, 13);
      if (pose === 1) expect(r.elastic).toBeLessThan(1e-25);
      for (const raw of p) {
        const a = solidStressAt(s, 0, raw.slice(3, 6), u);
        expect(a.type).toBe('hexa');
        const { rotation, stress: S } = a.corotational!;
        close(
          [S[0]![0]!, S[1]![1]!, S[2]![2]!, S[0]![1]!, S[1]![2]!, S[0]![2]!],
          raw.slice(6, 12),
          5e-12
        );
        close(rotation.flat(), raw.slice(12), 3e-14);
        if (!raw[2]) expect(r.elements[0]!).toEqual(a);
      }
    }
  }
}, 30000);

it('differentiates the finite-rotation face frame and each Gauss-point material on a warped cell', () => {
  const rows = cells.filter((r) => r[0] === 3 && r[1] === 4),
    u = Float64Array.from(rows.flatMap((x) => x.slice(6, 9)));
  const pointwise: SolidOptions = { ...native(3), corotation: 'pointwise' };
  const cases: SolidOptions[] = [native(3), pointwise, model(3), { ...model(3), material: 'stvk' }];
  for (const o of cases) {
    const s = createSparseSolid(o),
      d = createSolid(o);
    const a = solidResponse(d, u),
      b = sparseSolidResponse(s, u);
    close(a.internal, b.internal);
    const h = 1e-6;
    for (let f = 1; f <= 4; f++) {
      const direction = Array.from(u, (_, i) => Math.sin(0.3 * (i + 1) * f));
      const trial = (step: number) =>
        solidResponse(
          d,
          u.map((x, i) => x + direction[i]! * step)
        );
      const plus = trial(h),
        minus = trial(-h);
      const exact = plus.internal.map((v, k) => (v - minus.internal[k]!) / (2 * h));
      close(multiply(a.tangent, direction), exact, 1e-6);
      close(b.tangent.matvec(direction), exact, 1e-6);
      if (o.corotation !== 'chrono-10') {
        const work = direction.reduce((v, x, i) => v + x * a.internal[i]!, 0);
        expect(Math.abs(work - (plus.elastic - minus.elastic) / (2 * h))).toBeLessThan(3e-7);
      }
    }
    const skew = Math.max(
      ...a.tangent.flatMap((r, i) => r.map((v, j) => Math.abs(v - a.tangent[j]![i]!)))
    );
    if (o.corotation === 'chrono-10') expect(skew).toBeGreaterThan(0.1);
    else expect(skew).toBeLessThan(1e-10);
    expect(s.displacement.some(Boolean)).toBe(false);
  }
}, 30000);

it('replays a native 40-step warped brick pulse through JSON and YAML and rejects failed solves atomically', () => {
  const options = native(3);
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-solid', options }, 'yaml'),
    'yaml'
  );
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'solid', options }, 'json'),
    'json'
  );
  if (d.type !== 'solid' || s.type !== 'sparse-solid') throw Error('Incorrect type');
  const motion = read('motion');
  expect(motion.length).toBe(40);
  for (const r of motion) {
    for (let i = 4; i < 8; i++)
      s.load.set(
        [2.7 + 0.34 * (i - 4), -1.25 + 0.42 * (i - 5), 1.8 - 0.61 * (i - 4)].map((x) => r[3]! * x),
        3 * i
      );
    d.load.set(s.load);
    const report = stepSparseSolid(s, 0.003, step);
    expect(report.linear[0]?.factorNonzeros).toBeGreaterThan(0);
    stepSolid(d, 0.003, step);
    close(d.displacement, s.displacement);
    close(d.reaction, s.reaction);
    close(d.velocity, s.velocity);
    close(s.displacement.slice(18, 21), r.slice(7, 10), 1e-10);
    close(s.velocity.slice(18, 21), r.slice(10), 1e-9);
  }
  for (const m of [d, s]) {
    m.load[18] = 60;
    const state = {
      time: m.time,
      u: m.displacement.slice(),
      v: m.velocity.slice(),
      reaction: m.reaction.slice(),
    };
    const o = { ...step, maxIterations: 1 };
    expect(() =>
      m.type === 'solid' ? stepSolid(m, 0.1, o) : stepSparseSolid(m, 0.1, o)
    ).toThrow();
    expect({ time: m.time, u: m.displacement, v: m.velocity, reaction: m.reaction }).toEqual(state);
  }
}, 30000);

it('implements exact trilinear mass and pressure work on distorted bilinear faces', () => {
  // Reference x=a, y=b, z=c(1+0.4ab) for a,b,c in [0,1].
  const positions = corners.map((p) => [p[0]!, p[1]!, p[2]! * (1 + 0.4 * p[0]! * p[1]!)]);
  const mesh = {
    nodes: positions.map((position) => ({ position })),
    elements: [brick],
    massModel: 'consistent' as const,
    gravity: [0, 0, -1],
  };
  const s = createStructure(mesh),
    M = s.massMatrix!;
  expect(hexaVolume(s, 0)).toBeCloseTo(1.1, 13);
  expect(s.elements[0]!.volume).toBeCloseTo(1.1, 13);
  const integral = (i: number, j: number) => (i === j ? 1 / 3 : 1 / 6);
  const linear = (i: number, j: number) => (i && j ? 1 / 4 : 1 / 12);
  for (const [i, a] of corners.entries()) {
    let m = 0;
    for (const [j, b] of corners.entries()) {
      const xy = (f: typeof integral) => f(a[0]!, b[0]!) * f(a[1]!, b[1]!);
      const value = 2.7 * (xy(integral) + 0.4 * xy(linear)) * integral(a[2]!, b[2]!);
      expect(M.get(3 * i, 3 * j)).toBeCloseTo(value, 13);
      expect(M.get(3 * i, 3 * j + 2)).toBe(0);
      m += value;
    }
    expect(s.load[3 * i + 2]).toBeCloseTo(-m, 13);
  }
  const pressure = new Float64Array(24);
  for (let f = 0; f < 6; f++) {
    const face = hexaFaceForces(s, 0, f, 1);
    for (const [j, x] of face.entries()) pressure[j]! += x;
  }
  const h = 1e-6;
  for (let i = 0; i < 24; i++) {
    const volume = (x: number) =>
      hexaVolume(
        s,
        0,
        s.displacement.map((_, k) => (i === k ? x : 0))
      );
    expect(Math.abs(pressure[i]! + (volume(h) - volume(-h)) / (2 * h))).toBeLessThan(5e-10);
  }
  s.velocity.set(s.rest);
  const r = hexaPoint(s, 0, [0.3, -0.16, 0.2]);
  close(r.position, [0.65, 0.42, 0.6 * (1 + 0.4 * 0.65 * 0.42)]);
  close(r.velocity, r.position);
  expect(r.weights.reduce((v, x) => v + x, 0)).toBeCloseTo(1, 14);
  const load = hexaFaceForces(s, 0, 4, (p) => [1 + p[0]!, 0, 0]);
  expect(load[0]).toBeCloseTo(1 / 3, 13);
  expect(load[3]).toBeCloseTo(5 / 12, 13);
});
function bar(count: number, massModel: 'consistent' | 'lumped', width = 1) {
  const nodes = Array.from({ length: count + 1 }, (_, i) =>
    corners.slice(0, 4).map(([a, b]) => ({
      position: [a! * width, b! * width, i / count],
      fixed: [true, true, !i],
    }))
  ).flat();
  const elements = Array.from({ length: count }, (_, i) => ({
    ...brick,
    nodes: brick.nodes.map((j) => 4 * i + j),
    poisson: 0,
  }));
  return { nodes, elements, massModel };
}

it('recovers a uniform tensile patch and converges to the axial vibration frequency with both mass rules', () => {
  const target = Math.sqrt(brick.young / brick.density) / 4;
  for (const mass of ['lumped', 'consistent'] as const) {
    let prior = Infinity;
    for (const n of [1, 2, 4]) {
      const o = bar(n, mass, 0.2),
        s = createSparseStructure(o),
        d = createStructure(o);
      const f = structureModes(d)[0]!.frequency;
      const g = sparseStructureModes(s, 1, { relativeTolerance: 1e-8 }).modes[0]!.frequency;
      expect(f).toBeCloseTo(g, 7);
      const error = (f - target) * (mass === 'consistent' ? 1 : -1);
      expect(error).toBeGreaterThan(0);
      expect(error).toBeLessThan(prior / 3.6);
      prior = error;
      if (n === 1)
        expect(f * 2 * Math.PI).toBeCloseTo(Math.sqrt((mass === 'consistent' ? 3 : 2) * 1000), 10);
      const loads = hexaFaceForces(d, n - 1, 5, [0, 0, 27]);
      s.load.set(loads, 12 * (n - 1));
      d.load.set(s.load);
      solveStatic(d);
      solveSparseStatic(s);
      close(d.displacement, s.displacement);
      close(d.reaction, s.reaction);
      expect(d.displacement.at(-1)).toBeCloseTo(0.01, 12);
      for (const q of elementStress(s)) {
        if (q.type !== 'hexa') throw Error(q.type);
        expect(q.vonMises).toBeCloseTo(27, 9);
      }
      expect(hexaStressAt(d, 0, [0.11, 0.52, -1]).stress[2]![2]).toBeCloseTo(27, 10);
    }
  }
}, 30000);

it('solves the exact neo-Hookean tension law on a multi-cell bar and checks angular and volume invariance', () => {
  const o = bar(3, 'consistent');
  const d = createSolid(o),
    s = createSparseSolid(o);
  const stretch = 1.32;
  const pressure = (brick.young * (stretch - 1 / stretch)) / 2;
  d.load.set(hexaFaceForces(d, 2, 5, [0, 0, pressure]), 24);
  s.load.set(d.load);
  solveSolid(d, { ...step, steps: 2 });
  solveSparseSolid(s, { ...step, steps: 2 });
  close(d.displacement, s.displacement);
  expect(d.displacement.at(-1)).toBeCloseTo(stretch - 1, 10);
  for (let i = 0; i < 3; i++) expect(hexaVolume(s, i)).toBeCloseTo(stretch / 3, 11);
  const p = hexaPoint(s, 2, [0, 0, 0]);
  close(p.position, [0.5, 0.5, (5 * stretch) / 6]);
  const q = solidStressAt(d, 0, [-1, 0.6, 0.84]);
  expect(q.piola[2]![2]).toBeCloseTo(pressure, 7);
  const turned = new Float64Array(s.rest.length);
  for (let i = 0; i < turned.length; i += 3) {
    turned[i] = 1 - s.rest[i]! + s.rest[i + 2]! + s.displacement[i + 2]!;
    turned[i + 1] = 0.27;
    turned[i + 2] = -s.rest[i]! - s.rest[i + 2]!;
  }
  const result = sparseSolidResponse(s, turned);
  expect(result.elastic).toBeCloseTo(solidResponse(d).elastic, 8);
  for (let i = 0; i < 3; i++) expect(hexaVolume(s, i, turned)).toBeCloseTo(stretch / 3, 11);
}, 30000);

it('rejects a fold missed by all Gauss points, vertices and midpoint grids, and accepts valid subdivisions', () => {
  // det J = -0.025625/8 at (-1,-1,-0.5) even though all 27 lattice
  // values exceed 0.026/8 and all eight integration points exceed 0.85/8.
  const folded = [
    [-0.2, 0.5, 0.5],
    [1.1, -0.5, -0.4],
    [1.4, 1.4, 0.3],
    [0, 1, -0.4],
    [0.4, -0.3, 0.6],
    [1.6, 0, 1.6],
    [1.6, 1.6, 1.2],
    [0.2, 0.4, 1.5],
  ];
  const mesh = (positions: number[][]) => ({
    nodes: positions.map((position) => ({ position })),
    elements: [brick],
  });
  expect(() => createStructure(mesh(folded))).toThrow(/hexahedron/);
  const s = createSparseSolid(mesh(corners));
  const u = Float64Array.from(folded.flat(), (v, i) => v - s.rest[i]!);
  expect(() => sparseSolidResponse(s, u)).toThrow(/hexahedron/);
  expect(() => hexaVolume(s, 0, u)).toThrow(/hexahedron/);
  expect(() => solidStressAt(s, 0, [0, 0, 0], u)).toThrow(/hexahedron/);
  expect(() => hexaFaceForces(s, 0, -1, 1)).toThrow(/face/);
  expect(() => hexaPoint(s, 0, [1.01, 0, 0])).toThrow(/outside/);
  expect(() => hexaVolume(s, 0, new Float64Array(3))).toThrow(/displacement/);
  expect(() =>
    createSparseSolid({ ...model(), elements: [{ ...brick, nodes: [0, 1, 2, 3, 4, 5, 6, 6] }] })
  ).toThrow(/connectivity/);
  expect(() =>
    createSparseSolid({ ...model(), elements: [{ ...brick, nodes: [0, 3, 2, 1, 4, 7, 6, 5] }] })
  ).toThrow(/hexahedron/);
  // The top square is rotated 120° around its center. The in-plane
  // determinant falls to 1/4 in the middle but never reaches zero.
  const theta = (2 * Math.PI) / 3,
    a = Math.cos(theta),
    b = Math.sin(theta);
  const twist = corners.map(([x, y, z]) =>
    z
      ? [0.5 + a * (x! - 0.5) - b * (y! - 0.5), 0.5 + b * (x! - 0.5) + a * (y! - 0.5), z]
      : [x!, y!, 0]
  );
  const d = createStructure(mesh(twist));
  const e = d.elements[0]!;
  if (e.type !== 'hexa') throw Error(e.type);
  expect(Math.min(...e.hexa.coefficients)).toBeLessThan(0);
  expect(hexaVolume(d, 0)).toBeCloseTo(0.5, 13);
});

const materials = { ...brick, yieldStress: 20, hardening: 170 };
const locked = corners.map((position) => ({ position, fixed: [true, true, true] }));
it('integrates eight independent J2 histories, plastic work and unloading at small and finite strain', () => {
  const options = { nodes: locked, elements: [materials] };
  const eps = 0.048,
    mu = brick.young / (2 * (1 + brick.poisson));
  const alpha = (2 * mu * eps - materials.yieldStress) / (3 * mu + materials.hardening);
  for (const m of [createPlastic(options), createFinitePlastic(options)]) {
    const linear = m.type === 'plastic';
    function apply(strain: number[]) {
      for (let k = 0; k < 24; k++) {
        const x = strain[k % 3]!;
        m.prescribed[k] = m.rest[k]! * (linear ? x : Math.expm1(x));
      }
      if (m.type === 'plastic') solvePlastic(m);
      else solveFinitePlastic(m);
    }
    apply([eps, 0, 0]);
    const h = m.history[0]!;
    if (!('points' in h)) throw Error('Expected Gauss histories');
    expect(h.points).toHaveLength(8);
    for (const site of h.points!) expect(site.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
    apply([alpha, -alpha / 2, -alpha / 2]);
    close(m.reaction, new Float64Array(24), 1e-9);
    if (m.type === 'finite-plastic') {
      const result = finitePlasticResponse(m);
      expect(result.dissipated).toBeCloseTo(alpha * materials.yieldStress, 11);
      expect(result.hardening).toBeCloseTo(0.5 * materials.hardening * alpha ** 2, 11);
    }
  }
}, 30000);

it('differentiates non-associated current-volume flow with a warped plastic strain field and preserves history on rollback', () => {
  const options: FinitePlasticOptions = {
    nodes: locked,
    massModel: 'consistent',
    forceVolume: 'current',
    elements: [
      {
        ...materials,
        druckerPrager: {
          frictionAngle: Math.PI / 6,
          dilationAngle: Math.PI / 20,
          calibration: 'tension',
        },
      },
    ],
  };
  const d = createFinitePlastic(options),
    s = createSparseFinitePlastic(options);
  const u = Float64Array.from(
    corners.flatMap(([x, y, z]) => [0.086 * y! * (0.5 + 0.6 * z!), -0.021 * z!, -0.015 * x!])
  );
  const r = finitePlasticResponse(d, u),
    q = sparseFinitePlasticResponse(s, u);
  close(r.internal, q.internal);
  const sites = q.elements[0]!.points!.map((x) => x.equivalentPlasticStrain);
  expect(Math.max(...sites) - Math.min(...sites)).toBeGreaterThan(0.01);
  for (const f of [0.2, 0.7]) {
    const v = Array.from(u, (_, i) => Math.sin((i + 1) * f));
    const trial = (h: number) =>
      finitePlasticResponse(
        d,
        u.map((x, i) => x + h * v[i]!)
      );
    const h = 1e-6,
      p = trial(h),
      m = trial(-h);
    const fd = p.internal.map((x, i) => (x - m.internal[i]!) / (2 * h));
    close(multiply(r.tangent, v), fd, 1e-5);
    close(q.tangent.matvec(v), fd, 1e-5);
  }
  s.prescribed.set(u);
  solveSparseFinitePlastic(s);
  const saved = structuredClone(s.history);
  expect(s.history[0]!.points!.map((x) => x.equivalentPlasticStrain)).toEqual(sites);
  s.prescribed.fill(0);
  expect(() => stepAdaptive(s, 0.01, { initialStep: 0.005, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(s.history).toEqual(saved);
  expect(s.displacement).toEqual(u);
  expect(s.time).toBe(0);
}, 30000);

it('replays Chrono ANCF brick corner forces through a nonuniform Drucker–Prager reversal with constrained center curvature', () => {
  const rows = read('plastic');
  expect(rows.length).toBe(80);
  const model: FinitePlasticOptions = {
    forceVolume: 'current',
    nodes: locked,
    elements: [
      {
        ...brick,
        young: 1000,
        poisson: 0.25,
        density: 1,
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
  const d = createFinitePlastic(model);
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-finite-plastic', options: model }, 'json'),
    'json'
  );
  if (s.type !== 'sparse-finite-plastic') throw Error(s.type);
  let spread = 0;
  for (let i = 0; i < rows.length; i += 8) {
    const data = rows.slice(i, i + 8);
    d.prescribed.set(data.flatMap((r) => r.slice(6, 9)));
    s.prescribed.set(d.prescribed);
    solveFinitePlastic(d);
    solveSparseFinitePlastic(s);
    close(
      d.reaction,
      data.flatMap((r) => r.slice(9)),
      2e-12
    );
    close(s.reaction, d.reaction);
    expect(d.history).toEqual(s.history);
    const alpha = d.history[0]!.points!.map((p) => p.equivalentPlasticStrain);
    spread = Math.max(spread, Math.max(...alpha) - Math.min(...alpha));
  }
  expect(spread).toBeGreaterThan(0.05);
}, 30000);

it('assembles trusses, tetrahedra and hexahedra with a shared vertex and rejects mismatched interpolation on shared edges', () => {
  const nodes = [...corners, [2, 1, 1], [1, 2, 1], [1, 1, 2]].map((position) => ({ position }));
  const tetra = { ...brick, type: 'tetra' as const, nodes: [6, 8, 9, 10] };
  const truss = { type: 'truss' as const, nodes: [0, 10], area: 0.01, density: 2.7, young: 2700 };
  const mesh = { nodes, elements: [brick, tetra, truss], massModel: 'consistent' as const };
  const s = createSparseStructure(mesh),
    d = createStructure(mesh);
  const dir = Array.from(s.rest, (_, i) => Math.cos(i * 0.7));
  close(
    s.stiffness.matvec(dir),
    d.stiffness.map((r) => r.reduce((z, x, i) => z + x * dir[i]!, 0))
  );
  close(s.massMatrix!.matvec(dir), d.massMatrix!.matvec(dir));
  const mids = [
    [0, 1],
    [1, 2],
    [2, 0],
    [0, 3],
    [1, 3],
    [2, 3],
  ];
  const ids = [0, 1, 3, 4];
  const extra = mids.map(([a, b]) => ({
    position: corners[ids[a!]!]!.map((v, k) => (v + corners[ids[b!]!]![k]!) / 2),
  }));
  expect(() =>
    createStructure({
      nodes: [...nodes, ...extra],
      elements: [brick, { ...tetra, order: 2, nodes: [...ids, 11, 12, 13, 14, 15, 16] }],
    })
  ).toThrow(/midside/);
});
