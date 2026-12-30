import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createPlastic,
  createSparsePlastic,
  createFinitePlastic,
  createSparseFinitePlastic,
  plasticResponse,
  sparsePlasticResponse,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  solvePlastic,
  solveSparsePlastic,
  solveFinitePlastic,
  solveSparseFinitePlastic,
  stepPlastic,
  stepSparsePlastic,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  stepAdaptive,
  tetraPoint,
  tetraFaceForces,
  loadContinuum,
  serializeContinuum,
  type FinitePlasticOptions,
  type FinitePlastic,
  type Plastic,
  type SparsePlastic,
  type SparseFinitePlastic,
} from '../src/continuum';

const parent = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0, 0],
  [0.5, 0.5, 0],
  [0, 0.5, 0],
  [0, 0, 0.5],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
] as const;
const element = {
  type: 'tetra',
  order: 2,
  nodes: parent.map((_, i) => i),
  density: 1,
  young: 1000,
  poisson: 0.25,
  yieldStress: 40,
  hardening: 100,
} as const;
const druckerPrager = { frictionAngle: Math.PI / 6, dilationAngle: Math.PI / 10 };
function cell(curve = 0, dp = false, free: number[] = []): FinitePlasticOptions {
  return {
    nodes: parent.map(([r, s, t], i) => ({
      position: [r * (1 + curve * s), s, t],
      fixed: [0, 1, 2].map((j) => !free.includes(3 * i + j)),
    })),
    elements: [{ ...element, ...(dp && { druckerPrager }) }],
  };
}

function solve(
  m: FinitePlastic | SparseFinitePlastic | Plastic | SparsePlastic,
  steps = 1,
  maxIterations = 30
) {
  const opts = { steps, maxIterations, relativeTolerance: 1e-11, absoluteTolerance: 1e-10 };
  switch (m.type) {
    case 'finite-plastic':
      return solveFinitePlastic(m, opts);
    case 'sparse-finite-plastic':
      return solveSparseFinitePlastic(m, opts);
    case 'plastic':
      return solvePlastic(m, opts);
    case 'sparse-plastic':
      return solveSparsePlastic(m, opts);
  }
}

it('tracks varying axial yielding, elastic unloading and exact reference-volume work', () => {
  // εxx=e+k x, e=.08, k=.1. All sites yield. Δα=A+B x.
  // On the unit tetrahedron the means of x and x² are 1/4 and 1/10.
  const A = (800 * 0.08 - 40) / 1300,
    B = (800 * 0.1) / 1300;
  const mean = (a: number, b: number) => a + b / 4;
  const square = (a: number, b: number) => a * a + (a * b) / 2 + (b * b) / 10;
  for (const m of [createPlastic(cell()), createSparsePlastic(cell())]) {
    const e = m.elements[0]!;
    if (e.type !== 'tetra') throw Error();
    for (const [i, [x]] of parent.entries()) m.prescribed[3 * i] = 0.08 * x + 0.05 * x * x;
    solve(m, 3);
    const r = m.type === 'plastic' ? plasticResponse(m) : sparsePlasticResponse(m);
    const center = r.elements[0]!;
    if (center.type !== 'tetra') throw Error();
    expect(center.points).toHaveLength(14);
    expect(center.equivalentPlasticStrain).toBeCloseTo(mean(A, B), 12);
    for (const [i, q] of e.quadratic!.integration.entries()) {
      const x = tetraPoint(m, 0, q.coordinates!).rest[0]!;
      const point = center.points![i]!;
      expect(point.equivalentPlasticStrain).toBeCloseTo(A + B * x, 12);
      expect(point.plasticStrain[1]![1]).toBeCloseTo(-(A + B * x) / 2, 12);
      expect(point.vonMises).toBeCloseTo(40 + 100 * (A + B * x), 10);
    }
    expect(r.dissipated).toBeCloseTo((40 * mean(A, B)) / 6, 12);
    expect(r.hardening).toBeCloseTo((50 * square(A, B)) / 6, 12);
    // Elastic density is K εxx²/2 + q²/(6μ).
    const energy = ((1000 / 3) * square(0.08, 0.1) + square(40 + 100 * A, 100 * B) / 2400) / 6;
    expect(r.elastic).toBeCloseTo(energy, 12);
    const old = structuredClone(m.history);
    for (const [i, [x]] of parent.entries()) m.prescribed[3 * i]! -= 0.01 * x;
    solve(m);
    expect(m.history).toEqual(old);
  }
});

function variable(x: number, y: number, z: number) {
  return [0.09 * x * x - 0.12 * x * y, 0.13 * x * z - 0.05 * y * y, 0.04 * y * x + 0.02 * z];
}
for (const finite of [false, true])
  for (const dp of [false, true]) {
    it(
      'differentiates each curved-cell force at a committed history, finite=' +
        finite +
        ', nonassociated=' +
        dp,
      () => {
        const input = cell(0.4, dp);
        const dense = finite ? createFinitePlastic(input) : createPlastic(input);
        const sparse = finite ? createSparseFinitePlastic(input) : createSparsePlastic(input);
        const u = Float64Array.from(parent.flatMap(([x, y, z]) => variable(x, y, z)));
        for (const m of [dense, sparse]) {
          for (const [i, [x, y, z]] of parent.entries())
            m.prescribed.set([0.22 * y * z, -0.08 * x * y, 0.05 * z * x], 3 * i);
          solve(m);
        }
        const before = structuredClone(dense);
        const response = (v: Float64Array) =>
          dense.type === 'plastic' ? plasticResponse(dense, v) : finitePlasticResponse(dense, v);
        const a = response(u),
          b =
            sparse.type === 'sparse-plastic'
              ? sparsePlasticResponse(sparse, u)
              : sparseFinitePlasticResponse(sparse, u);
        expect(a.internal).toEqual(b.internal);
        expect(a.elements).toEqual(b.elements);
        const h = 1e-6;
        const potential = (r: typeof a) => r.elastic + r.hardening + r.dissipated;
        let asymmetry = 0;
        for (let j = 0; j < 30; j++) {
          const p = u.slice(),
            q = u.slice();
          p[j]! += h;
          q[j]! -= h;
          const plus = response(p),
            minus = response(q);
          if (!dp)
            expect((potential(plus) - potential(minus)) / (2 * h)).toBeCloseTo(a.internal[j]!, 6);
          for (let i = 0; i < 30; i++) {
            const k = a.tangent[i]![j]!;
            expect(k).toBeCloseTo(b.tangent.get(i, j), 10);
            expect(k).toBeCloseTo((plus.internal[i]! - minus.internal[i]!) / (2 * h), 5);
            asymmetry = Math.max(asymmetry, Math.abs(k - a.tangent[j]![i]!));
          }
        }
        if (dp) expect(asymmetry).toBeGreaterThan(1);
        else expect(asymmetry).toBeLessThan(1e-10);
        expect(dense).toEqual(before);
      }
    );
  }

// Six tetrahedra share the center and all edge midpoints of the unit cube.
function cube() {
  const nodes = Array.from({ length: 27 }, (_, i) => {
    const position = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map((x) => x / 2);
    return { position, fixed: position.map((x) => x === 0) };
  });
  const elements = [];
  for (const b of [2, 6, 18])
    for (const delta of [2, 6, 18])
      if (delta !== b) {
        const c = b + delta;
        elements.push({
          ...element,
          nodes: [0, b, c, 26, b / 2, (b + c) / 2, c / 2, 13, 13 + b / 2, 13 + c / 2],
        });
      }
  return { nodes, elements };
}
for (const finite of [false, true]) {
  it(
    'solves a 27-node free patch in tension and recovers the permanent set, finite=' + finite,
    () => {
      const input = cube();
      const meshes = finite
        ? [createFinitePlastic(input), createSparseFinitePlastic(input)]
        : [createPlastic(input), createSparsePlastic(input)];
      const strain = (x: number) => (finite ? Math.expm1(x) : x);
      for (const m of meshes) {
        const traction = finite ? 50 / Math.exp(0.15) : 50;
        for (const [i, e] of m.elements.entries())
          if (e.nodes[1] === 2) {
            const f = tetraFaceForces(m, i, 0, [traction, 0, 0]);
            for (const [j, node] of e.nodes.entries()) m.load[3 * node]! += f[3 * j]!;
          }
        let maxError = 0;
        for (const unload of [false, true]) {
          if (unload) m.load.fill(0);
          expect(solve(m, 2).residual).toBeLessThan(1e-8);
          const axial = strain(unload ? 0.1 : 0.15),
            transverse = strain(unload ? -0.05 : -0.0625);
          for (const [i, u] of m.displacement.entries())
            maxError = Math.max(
              maxError,
              Math.abs(u - m.rest[i]! * (i % 3 === 0 ? axial : transverse))
            );
          for (const h of m.history) {
            if ('type' in h && h.type === 'truss') throw Error();
            for (const p of h.points!) expect(p.equivalentPlasticStrain).toBeCloseTo(0.1, 8);
          }
        }
        expect(maxError).toBeLessThan(1e-8);
      }
    },
    20000
  );
}

for (const finite of [false, true]) {
  it(
    'controls adaptive errors from off-center sites on a fully prescribed cell, finite=' + finite,
    () => {
      const input = cell(0, true);
      const meshes = finite
        ? [createFinitePlastic(input), createSparseFinitePlastic(input)]
        : [createPlastic(input), createSparsePlastic(input)];
      for (const m of meshes) {
        // The center remains undeformed with no free DOFs, so only point histories can trigger rejection.
        for (const [i, [, y]] of parent.entries()) m.prescribed[3 * i] = 0.31 * (y - 0.25) ** 2;
        solve(m);
        for (const [i, [, y]] of parent.entries()) m.prescribed[3 * i + 2] = 0.27 * (y - 0.25) ** 2;
        const opts = { relativeTolerance: 0.02, strainTolerance: 1e-5 };
        const before = structuredClone(m);
        expect(() => stepAdaptive(m, 0.1, { ...opts, maxAttempts: 1 })).toThrow(AdaptiveStepError);
        expect(m).toEqual(before);
        const report = stepAdaptive(m, 0.1, opts);
        expect(report.rejected).toBeGreaterThan(0);
        expect(m.time).toBe(0.1);
        const h = m.history[0]!;
        if ('type' in h && h.type === 'truss') throw Error();
        expect(h.equivalentPlasticStrain).toBe(0);
        expect(h.points!.some((p) => p.equivalentPlasticStrain > 0.1)).toBe(true);
        expect(h.points!.some((p) => p.equivalentPlasticStrain === 0)).toBe(true);
      }
      expect(meshes[0]!.history).toEqual(meshes[1]!.history);
    },
    20000
  );
}

it('replays a curved sparse YAML specimen and dense JSON specimen with independent dilation', () => {
  const s = loadContinuum(
    readFileSync(new URL('../../examples/quadratic-plastic.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  const options = cell(0.2, true, [12, 13, 14]);
  const d = loadContinuum(serializeContinuum({ version: 1, type: 'finite-plastic', options }));
  if (s.type !== 'sparse-finite-plastic' || d.type !== 'finite-plastic') throw Error();
  d.load[13] = -9;
  for (const m of [s, d]) {
    for (const release of [false, true]) {
      if (release) m.load.fill(0);
      solve(m, 4);
      const r =
        m.type === 'finite-plastic' ? finitePlasticResponse(m) : sparseFinitePlasticResponse(m);
      expect(m.displacement[13]).toBeCloseTo(release ? -0.053169692 : -0.07717016, 8);
      expect(r.elements[0]!.points!.filter((x) => x.equivalentPlasticStrain > 0)).toHaveLength(11);
      expect(r.dissipated).toBeCloseTo(0.396832871, 8);
      expect(m.history[0]!.points!.some((h) => h.deviatoricPlasticWork! > 0)).toBe(true);
    }
  }
});

it('retains all points and accepted loads through failed Newton solves after an implicit step', () => {
  const input = cell(0.2, true, [12, 13, 14]);
  const meshes = [
    createPlastic(input),
    createSparsePlastic(input),
    createFinitePlastic(input),
    createSparseFinitePlastic(input),
  ];
  for (const m of meshes) {
    m.load[13] = -9;
    const options = { steps: 3 };
    switch (m.type) {
      case 'plastic':
        stepPlastic(m, 0.02, options);
        break;
      case 'sparse-plastic':
        stepSparsePlastic(m, 0.02, options);
        break;
      case 'finite-plastic':
        stepFinitePlastic(m, 0.02, options);
        break;
      case 'sparse-finite-plastic':
        stepSparseFinitePlastic(m, 0.02, options);
        break;
    }
    const h = m.history[0]!;
    if ('type' in h && h.type === 'truss') throw Error();
    expect(h.points!.some((p) => p.equivalentPlasticStrain > 0)).toBe(true);
    expect(m.time).toBe(0.02);
    m.load[13] = 9;
    const before = structuredClone(m);
    expect(() => solve(m, 2, 1)).toThrow(/Newton/);
    expect(m).toEqual(before);
  }
  for (const k of [0, 2])
    for (const [i, x] of meshes[k]!.displacement.entries()) {
      expect(x).toBeCloseTo(meshes[k + 1]!.displacement[i]!, 10);
      expect(meshes[k]!.velocity[i]!).toBeCloseTo(meshes[k + 1]!.velocity[i]!, 9);
      expect(meshes[k]!.reaction[i]!).toBeCloseTo(meshes[k + 1]!.reaction[i]!, 8);
    }
});

it('discards earlier increments on a fold between quadrature points', () => {
  for (const m of [createFinitePlastic(cell()), createSparseFinitePlastic(cell())]) {
    // J = 1 − 1.02 x. All quadrature points and the center remain positive.
    for (const [i, [x]] of parent.entries()) m.prescribed[3 * i] = -0.51 * x * x;
    const before = structuredClone(m);
    const opts = { steps: 4 };
    expect(() =>
      m.type === 'finite-plastic'
        ? stepFinitePlastic(m, 0.1, opts)
        : stepSparseFinitePlastic(m, 0.1, opts)
    ).toThrow(/Folded/);
    expect(m).toEqual(before);
  }
});

it('rejects incomplete and corrupt material histories and incompatible interpolation options', () => {
  const small = createPlastic(cell());
  const old = small.history[0]!;
  if (old.type !== 'tetra') throw Error();
  small.history = [{ ...old, points: old.points!.slice(1) }];
  expect(() => plasticResponse(small)).toThrow(/point history/);
  old.points![6]!.plasticStrain[0]![1] = 0.01;
  small.history = [old];
  expect(() => plasticResponse(small)).toThrow(/symmetric/);
  const large = createFinitePlastic(cell());
  const history = large.history[0]!;
  large.history = [{ ...history, points: [] }];
  expect(() => finitePlasticResponse(large)).toThrow(/point history/);
  large.history = [
    {
      ...history,
      points: history.points!.map((p, i) => (i === 5 ? { ...p, inversePlasticMetric: [[0]] } : p)),
    },
  ];
  expect(() => finitePlasticResponse(large)).toThrow(/metric/);
  for (const type of ['plastic', 'sparse-plastic', 'finite-plastic', 'sparse-finite-plastic']) {
    const scenario = { version: 1, type, options: { ...cell(), quadraticConvention: 'chrono-10' } };
    expect(() => loadContinuum(JSON.stringify(scenario))).toThrow(/quadraticConvention/);
  }
});

it('differentiates the current-volume force at each integration site', () => {
  const m = createSparseFinitePlastic({ ...cell(0.45, true), forceVolume: 'current' });
  const u = Float64Array.from(parent.flatMap(([x, y, z]) => variable(x, y, z)));
  const r = sparseFinitePlasticResponse(m, u);
  const direction = Array.from(u, (_, i) => Math.sin(i + 1));
  const change = r.tangent.matvec(direction);
  const h = 1e-6;
  const trial = (t: number) =>
    sparseFinitePlasticResponse(
      m,
      u.map((x, i) => x + t * direction[i]!)
    ).internal;
  const plus = trial(h),
    minus = trial(-h);
  for (const [i, x] of change.entries()) expect(x).toBeCloseTo((plus[i]! - minus[i]!) / (2 * h), 5);
});

it('assembles a sparse mixed truss and ten-node model above the dense size limit', () => {
  // 52 ten-node specimens linked via axial bars. Sharing one history between specimens
  // would give the wrong plastic strains on the alternating unloaded specimens.
  const count = 52;
  const nodes = Array.from({ length: count }, (_, k) =>
    parent.map(([x, y, z]) => ({
      position: [x + 2 * k, y, z],
      fixed: [true, true, true],
      prescribed: [k % 2 ? 0.1 * x : 0, 0, 0],
    }))
  ).flat();
  const cells = Array.from({ length: count }, (_, i) => ({
    ...element,
    nodes: element.nodes.map((n) => 10 * i + n),
  }));
  const bars = Array.from({ length: count - 1 }, (_, i) => ({
    type: 'truss' as const,
    area: 0.01,
    density: 1,
    young: 1000,
    yieldStress: 40,
    nodes: [10 * i + 1, 10 * (i + 1)],
  }));
  const m = createSparsePlastic({ nodes, elements: [...cells, ...bars] });
  solveSparsePlastic(m);
  const state = sparsePlasticResponse(m);
  expect(state.tangent.nnz).toBeLessThan(31 * m.rest.length);
  for (const [i, h] of m.history.entries()) {
    if (i >= count) {
      expect(h.type).toBe('truss');
      continue;
    }
    if (h.type !== 'tetra') throw Error();
    for (const p of h.points!)
      expect(p.equivalentPlasticStrain).toBeCloseTo(i % 2 ? 40 / 1300 : 0, 11);
  }
});
