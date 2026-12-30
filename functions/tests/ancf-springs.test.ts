import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableSpringForces,
  ancfCablePointLoad,
  ancfCableSection,
  ancfCableResponse,
  sparseAncfCableResponse,
  stepAncfCable,
  stepSparseAncfCable,
  solveAncfCable,
  solveSparseAncfCable,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type AncfCableNode,
  type AncfCableElement,
  type AncfCableOptions,
  type AncfCableSpring,
} from '../src/index';
const settings = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
const anchor = [1.05, 0.3, 0.4],
  zero = [0, 0, 0];
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-10) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)))).toBeLessThan(tol);
};
function config(n = 1, pair = 0, damped = false): AncfCableOptions {
  const nodes: AncfCableNode[] = [],
    elements: AncfCableElement[] = [];
  for (const tip of [[1, 0, 0], anchor].slice(0, pair + 1)) {
    for (let i = 0; i <= n; i++) {
      const j = nodes.length;
      nodes.push({
        position: [tip[0]! + (i - n) / n, tip[1]!, tip[2]!],
        slope: [1, 0, 0],
        fixed: Array<boolean>(6).fill(!i),
      });
      if (i > 0)
        elements.push({ nodes: [j - 1, j], young: 1e5, density: 500, area: 0.01, inertia: 0.0001 });
    }
  }
  return {
    nodes,
    elements,
    springs: [
      {
        a: { node: n },
        b: pair ? { node: 2 * n + 1 } : { position: anchor },
        stiffness: 130,
        damping: damped ? 2.5 : 0,
      },
    ],
  };
}
it('reproduces Chrono ChElementSpring with one or two flexible ends during load reversal and damped motion', () => {
  const rows = readFileSync(new URL('./fixtures/chrono-ancf-springs.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
  expect(rows).toHaveLength(14);
  let checked = 0;
  for (const [n, pair, mode] of [
    [1, 0, 0],
    [2, 1, 0],
    [2, 0, 1],
    [1, 1, 2],
  ] as const) {
    const m = (pair ? createSparseAncfCable : createAncfCable)(config(n, pair, mode === 2));
    for (let j = 1; j <= (mode ? 12 : 3); j++) {
      const factor = mode ? (j <= 6 ? 1 : 0) : [0, 1, -0.5, 0][j]!;
      m.load.set(
        [2, 3, -1].map((x) => factor * x),
        6 * n
      );
      if (pair)
        m.load.set(
          [0, -1, -2].map((x) => factor * x),
          6 * (2 * n + 1)
        );
      if (m.type === 'ancf-cable') {
        if (mode) stepAncfCable(m, 0.002, settings);
        else solveAncfCable(m, { ...settings, steps: 12 });
      } else if (mode) stepSparseAncfCable(m, 0.002, settings);
      else solveSparseAncfCable(m, { ...settings, steps: 12 });
      const r = rows.find((a) => a[0] === n && a[1] === pair && a[2] === mode && a[3] === j);
      if (!r) continue;
      checked++;
      const row = ancfCableSpringForces(m)[0]!;
      const slope = [0, 1, 2].map((i) => m.rest[6 * n + i + 3]! + m.displacement[6 * n + i + 3]!);
      close(
        [
          ...row.pointA,
          ...row.pointB,
          ...m.velocity.slice(6 * n, 6 * n + 3),
          ...(pair ? m.velocity.slice(-6, -3) : zero),
          ...slope,
          row.tension,
        ],
        r.slice(4, 20),
        mode ? 1e-9 : 6e-9
      );
    }
  }
  expect(checked).toBe(rows.length);
}, 30000);
const spring: AncfCableSpring = {
  a: { element: 0, parameter: 0.23 },
  b: { element: 0, parameter: 0.78 },
  stiffness: 130,
  damping: 2.5,
  restLength: 0.47,
};
it('transfers both ends on a curved span and differentiates the rotating dashpot force and elastic energy', () => {
  const input = { ...config(), springs: [spring] },
    c = createAncfCable(input),
    s = createSparseAncfCable(input);
  const base = createAncfCable({ ...input, springs: [] });
  c.displacement.set([0.12, -0.08, 0.14, 0.09, 0.03, -0.04, 0.02, 0.06, -0.01, 0.1, -0.1, 0.03]);
  c.velocity.set([0.1, 0.2, 0.3, 0.4, 0.6, 0.5, 0.9, 0.2, -0.1, 0.5, 0.6, 0.4]);
  const u = c.displacement,
    v = c.velocity;
  const r = ancfCableResponse(c),
    n = ancfCableResponse(base, u, v),
    csr = sparseAncfCableResponse(s, u, v);
  const row = r.springs[0]!;
  expect(ancfCableSpringForces(c)).toEqual(r.springs);
  expect(csr.springs).toEqual(r.springs);
  expect(r.springPower).toBeGreaterThan(0);
  expect(r.materialPower).toBeCloseTo(2.5 * row.speed ** 2, 12);
  expect(r.strainEnergy - n.strainEnergy).toBeCloseTo(row.energy, 11);
  close(row.pointA, ancfCableSection(c, 0, 0.23).position);
  close(row.pointB, ancfCableSection(c, 0, 0.78).position);
  close(
    row.forceOnA,
    row.forceOnB.map((x) => -x)
  );
  const a = ancfCablePointLoad(c, 0, 0.23, row.forceOnA),
    b = ancfCablePointLoad(c, 0, 0.78, row.forceOnB);
  close(
    r.internal,
    n.internal.map((x, i) => x - a[i]! - b[i]!)
  );
  expect(Math.abs(r.tangent[0]![1]! - r.tangent[1]![0]!)).toBeGreaterThan(1e-4);
  const h = 1e-6;
  for (let j = 0; j < 12; j++) {
    const d = (x: Float64Array, sign: number) => x.map((v, i) => (i === j ? v + sign * h : v));
    const l = ancfCableResponse(c, d(u, -1), v),
      p = ancfCableResponse(c, d(u, 1), v);
    expect((p.strainEnergy - l.strainEnergy) / (2 * h)).toBeCloseTo(
      r.internal[j]! - r.dampingForce[j]!,
      6
    );
    const vl = ancfCableResponse(c, u, d(v, -1)),
      vp = ancfCableResponse(c, u, d(v, 1));
    for (let i = 0; i < 12; i++) {
      const k = r.tangent[i]![j]!,
        D = r.dampingMatrix![i]![j]!;
      expect((p.internal[i]! - l.internal[i]!) / (2 * h)).toBeCloseTo(k, 5);
      expect((vp.internal[i]! - vl.internal[i]!) / (2 * h)).toBeCloseTo(D, 6);
      expect(csr.tangent.get(i, j)).toBeCloseTo(k, 10);
      expect(csr.dampingMatrix!.get(i, j)).toBeCloseTo(D, 10);
    }
  }
});
it('does no work under rigid rotation and preserves a specified prestress with a Chrono reference', () => {
  const input = config();
  const c = createAncfCable({
    ...input,
    elements: input.elements.map((e) => ({ ...e, reference: 'chrono-10' })),
    springs: [spring],
  });
  const r = ancfCableResponse(c);
  expect(r.springEnergy).toBeCloseTo(0.5 * 130 * 0.08 ** 2, 12);
  expect(Math.hypot(...r.internal)).toBeGreaterThan(1);
  c.displacement.set([2, 3, 4, -1, 1, 0, 1, 4, 4, -1, 1, 0]);
  c.velocity.set([-3, 2, 0, -1, 0, 0, -4, 2, 0, -1, 0, 0]);
  const row = ancfCableSpringForces(c)[0]!;
  close(row.forceOnA, [0, 130 * 0.08, 0]);
  expect(row.dampingPower).toBeLessThan(1e-24);
});
it('reports equal and opposite support forces at a preloaded anchor and supports pure dashpots', () => {
  const input = config();
  const c = createAncfCable({
    ...input,
    frames: [{ node: 1, position: [1, 0, 0] }],
    springs: [{ a: { node: 1 }, b: { position: [1, 1, 0] }, restLength: 0.8, stiffness: 100 }],
  });
  solveAncfCable(c);
  close(c.reaction.slice(6, 9), [0, -20, 0]);
  close(ancfCableSpringForces(c)[0]!.forceOnB, [0, -20, 0]);
  const d = createSparseAncfCable({
    ...input,
    springs: [{ a: { node: 1 }, b: { position: [1, 1, 0] }, stiffness: 0, damping: 3 }],
  });
  d.velocity[7] = 0.5;
  const report = sparseAncfCableResponse(d);
  close(report.springs[0]!.forceOnA, [0, -1.5, 0]);
  expect(report.springEnergy).toBe(0);
});
it('retains spring descriptors across scenarios, adaptive integration and failed steps', () => {
  const input = { ...config(), springs: [spring] };
  for (const format of ['json', 'yaml'] as const) {
    const c = loadContinuum(
      serializeContinuum(
        {
          version: 1,
          type: format === 'json' ? 'ancf-cable' : 'sparse-ancf-cable',
          options: input,
        },
        format
      ),
      format
    );
    if (c.type !== 'ancf-cable' && c.type !== 'sparse-ancf-cable') throw Error(c.type);
    const initial = ancfCableSpringForces(c)[0]!.energy;
    stepAdaptive(c, 0.002, { maxStep: 0.001, relativeTolerance: 0.1, velocityTolerance: 0.1 });
    expect(ancfCableSpringForces(c)[0]!.energy).toBeLessThan(initial);
    const capture = () =>
      structuredClone([
        c.time,
        c.displacement,
        c.velocity,
        c.reaction,
        c.previousLoad,
        ancfCableSpringForces(c),
      ]);
    const before = capture();
    expect(() => stepAdaptive(c, 0.004, { maxStep: 0.001, maxAttempts: 1 })).toThrow();
    expect(capture()).toEqual(before);
  }
}, 30000);
it('rejects ambiguous, collapsed and ill-conditioned axial connectors', () => {
  const input = config();
  for (const bad of [
    { a: { node: 9 } },
    { a: { node: 1, position: anchor } },
    { a: { element: 1, parameter: 0.2 } },
    { b: { element: 0, parameter: 1.1 } },
    { a: spring.b },
    { a: { position: zero }, b: { position: anchor } },
    { stiffness: -1 },
    { damping: NaN },
    { stiffness: 0, damping: 0 },
    { restLength: 0 },
  ]) {
    expect(() => createAncfCable({ ...input, springs: [{ ...spring, ...bad }] })).toThrow();
  }
  const c = createAncfCable({
    ...input,
    springs: [{ a: { node: 1 }, b: { position: [2, 0, 0] }, stiffness: 10 }],
  });
  c.displacement[6] = 1;
  expect(() => ancfCableSpringForces(c)).toThrow(/direction/);
});
