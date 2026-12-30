import { it, expect } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  discoverAncfCablePairs,
  sampleAncfCablePairs,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type AncfCableOptions,
  type AncfCableLineOptions,
  type AncfCableNode,
  type AncfCableElement,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';
import { cablePairs } from '../src/continuum/ancf-self';

const material = { young: 1e5, area: 0.01, inertia: 0.0001, density: 500 };
const pressure = { normalStiffness: 5000, cableRadius: 0.025 };
const friction = { friction: 0.25, shearDamping: 5, normalDamping: 20 };
const fixed = Array<boolean>(6).fill(true);
const automatic = { maxSpacing: 0.25 };
function lines(
  counts = [1, 1],
  levels = [0, 0.04],
  angles = [0, 0],
  options: AncfCableLineOptions = automatic
): AncfCableOptions {
  const nodes: AncfCableNode[] = [],
    elements: AncfCableElement[] = [];
  for (const [i, n] of counts.entries()) {
    const angle = angles[i] ?? 0;
    const slope = [Math.cos(angle), Math.sin(angle), 0];
    for (let j = 0; j <= n; j++) {
      const t = j / n - 0.5;
      const id = nodes.length;
      nodes.push({ position: [0.5 + t * slope[0]!, t * slope[1]!, levels[i]!], slope });
      if (j) elements.push({ ...material, nodes: [id - 1, id], length: 1 / n });
    }
  }
  return { nodes, elements, selfContact: { ...pressure, automatic: options } };
}
function cross(a: ArrayLike<number>, b: ArrayLike<number>) {
  return [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return a[j]! * b[k]! - b[j]! * a[k]!;
  });
}
function balance(s: AncfCable | SparseAncfCable, f: ArrayLike<number>) {
  const force = [0, 0, 0],
    moment = [0, 0, 0];
  for (let i = 0; i < s.rest.length; i += 3) {
    const q = [0, 1, 2].map((j) => s.rest[i + j]! + s.displacement[i + j]!);
    const m = cross(q, [f[i]!, f[i + 1]!, f[i + 2]!]);
    for (let j = 0; j < 3; j++) {
      if (i % 6 === 0) force[j]! += f[i + j]!;
      moment[j]! += m[j]!;
    }
  }
  return Math.max(...[...force, ...moment].map(Math.abs));
}
it('integrates exactly on parallel lines across unequal meshes, seam crossings and reversed tangents', () => {
  for (const counts of [
    [1, 1],
    [1, 4],
    [5, 3],
    [4, 8],
  ]) {
    const s = createSparseAncfCable(lines(counts, [0, 0.04], [0, Math.PI]));
    const response = sparseAncfCableResponse(s);
    const c = response.selfContact!;
    expect(c.discovery!.unresolved).toEqual([]);
    expect(c.points.reduce((sum, p) => sum + p.referenceWeight!, 0)).toBeCloseTo(1, 12);
    expect(c.points.reduce((sum, p) => sum + p.normalForce, 0)).toBeCloseTo(50, 10);
    expect(c.pressureEnergy).toBeCloseTo(0.25, 11);
    expect(balance(s, c.load)).toBeLessThan(1e-10);
    let lower = 0;
    for (let i = 0; i <= counts[0]!; i++) lower += c.load[6 * i + 2]!;
    expect(lower).toBeCloseTo(-50, 9);
  }
  const base = lines();
  const s = createAncfCable({
    ...base,
    nodes: base.nodes.map((p) => ({
      ...p,
      slope: [2, 0, 0],
      position: [2 * p.position[0]!, 0, p.position[2]!],
    })),
  });
  // The pressure remains per unit nominal length after extension.
  expect(ancfCableResponse(s).selfContact!.load[2]).toBeCloseTo(-25, 10);
});
it('distinguishes multiple overlapping target strands and adds support reactions', () => {
  const options = lines([1, 1, 1], [0, 0.04, -0.042]);
  const d = createAncfCable({ ...options, nodes: options.nodes.map((p) => ({ ...p, fixed })) });
  solveAncfCable(d);
  const report = d.lastSelfContact!;
  expect(report.discovery!.candidates).toEqual([
    { a: 0, b: 1 },
    { a: 0, b: 2 },
  ]);
  expect(report.points.filter((p) => p.a.element === 0)).toHaveLength(16);
  expect(d.reaction[2]! + d.reaction[8]!).toBeCloseTo(10, 9);
  expect(balance(d, d.reaction)).toBeLessThan(1e-9);
  for (const p of report.points) {
    const { a, b } = report.discovery!.candidates[p.pair]!;
    expect([p.a.element, p.b.element].sort()).toEqual([a, b]);
  }
});
it('uses full topology for folded strands even with an omitted connector, and filters short neighbors', () => {
  const base = lines([1, 1], [0, 0.04], [0, Math.PI]);
  const folded = (o: Partial<AncfCableLineOptions>) =>
    createAncfCable({
      ...base,
      elements: [
        ...base.elements,
        { ...material, nodes: [1, 2], length: 0.3, reference: 'initial-strain' },
      ],
      selfContact: { ...pressure, automatic: { ...automatic, elements: [1, 0], ...o } },
    });
  expect(discoverAncfCablePairs(folded({ scope: 'between' })).candidates).toEqual([]);
  expect(discoverAncfCablePairs(folded({ exclusionLength: 0.31 })).candidates).toEqual([]);
  expect(ancfCableResponse(folded({ scope: 'within' })).selfContact!.pressureEnergy).toBeCloseTo(
    0.25,
    9
  );
  const fine = createSparseAncfCable(lines([64], [0]));
  expect(discoverAncfCablePairs(fine).candidates).toEqual([]);
  const short = createSparseAncfCable(lines([64], [0], [0], { ...automatic, exclusionLength: 0 }));
  const hits = discoverAncfCablePairs(short).candidates;
  expect(hits.some((p) => p.a === 0 && p.b === 2)).toBe(true);
  expect(hits.some((p) => p.b - p.a <= 1)).toBe(false);
});
it('chooses a sparse sweep axis and finds a new swept pair among 512 separate cables', () => {
  const n = 512;
  const s = createSparseAncfCable(
    lines(
      Array<number>(n).fill(1),
      Array.from({ length: n }, (_, i) => 0.1 * i)
    )
  );
  expect(discoverAncfCablePairs(s)).toEqual({ spans: n, axis: 2, tests: 0, candidates: [] });
  const u = s.displacement.slice();
  u[2] = u[8] = 0.16;
  expect(discoverAncfCablePairs(s, u)).toEqual({
    spans: n,
    axis: 2,
    tests: 2,
    candidates: [
      { a: 0, b: 1 },
      { a: 0, b: 2 },
    ],
  });
  expect(discoverAncfCablePairs(s).tests).toBe(0);
});
it('detects a curved span with both endpoints outside the other hull and projects to a moving cubic', () => {
  const base = lines([1, 1], [0, 0.04], [0, 0], { maxSpacing: 0.05 });
  const nodes = base.nodes.map((p, i) =>
    i >= 2
      ? p
      : {
          position: [p.position[0]!, 0, -0.1],
          slope: [1, 0, i ? -0.4 : 0.4],
        }
  );
  const s = createAncfCable({ ...base, nodes });
  expect(discoverAncfCablePairs(s).candidates).toEqual([{ a: 0, b: 1 }]);
  const report = ancfCableResponse(s).selfContact!;
  expect(report.pressureEnergy).toBeGreaterThan(0);
  const p = report.points.find((h) => h.a.element === 1)!;
  const x = p.b.parameter;
  expect(x).toBeGreaterThan(0);
  expect(x).toBeLessThan(1);
  expect(Math.abs(x - p.a.parameter)).toBeGreaterThan(0.0001);
  expect(p.normal[0]! + p.normal[2]! * 0.4 * (1 - 2 * x)).toBeCloseTo(0, 11);
});
it('converges to the integrated pressure at a right angle and flags unsampled geometric overlap', () => {
  const z = 0.04,
    r = 0.05,
    a = Math.sqrt(r * r - z * z);
  const exact = 2 * 5000 * z * (r * Math.asinh(a / z) - a);
  const run = (n: number) =>
    createAncfCable(lines([1, 1], [0, z], [0, Math.PI / 2], { maxSpacing: 1 / n }));
  const coarse = run(4);
  const c = ancfCableResponse(coarse).selfContact!;
  expect(c.points).toHaveLength(0);
  expect(c.discovery!.unresolved).toEqual([0]);
  expect(() => stepAncfCable(coarse, 0.0001)).toThrow(/maxSpacing/);
  expect(coarse.time).toBe(0);
  const error = (n: number) => {
    const report = sampleAncfCablePairs(run(n));
    return Math.abs(report.load[14]! + report.load[20]! - exact);
  };
  expect(error(16)).toBeGreaterThan(0.4);
  expect(error(256)).toBeLessThan(0.001);
});
it('balances power and common spin on oblique and parallel sliding lines', () => {
  for (const theta of [0, 0.09, Math.PI]) {
    const s = createAncfCable({
      ...lines([1, 1], [0, 0.04], [0, theta]),
      selfContact: { ...pressure, ...friction, automatic },
    });
    for (const i of [12, 18]) s.velocity.set([1, 0, -0.1], i);
    const response = () => sampleAncfCablePairs(s, 0.001);
    expect(response()).toEqual(
      ancfCableResponse(s, s.displacement, s.velocity, 0.001).selfContact!
    );
    const c = response();
    expect(balance(s, c.load)).toBeLessThan(1e-10);
    const power = c.load.reduce((sum, f, i) => sum + f * s.velocity[i]!, 0);
    const pressureWork = c.points.reduce((sum, p) => {
      const speed = (p.a.element === 0 ? 1 : -1) * (p.normal[0]! - 0.1 * p.normal[2]!);
      return sum + p.referenceWeight! * 5000 * p.depth * speed;
    }, 0);
    expect(c.frictionPower).toBeGreaterThan(0);
    expect(power).toBeCloseTo(pressureWork - c.frictionPower - c.dampingPower, 10);
    if (theta !== 0.09) {
      expect(c.frictionPower).toBeCloseTo(5, 10);
      expect(c.dampingPower).toBeCloseTo(0.2, 10);
      expect(c.load[12]! + c.load[18]!).toBeCloseTo(-5, 10);
    }
    for (let j = 0; j < 24; j += 3) {
      const spin = cross([0.7, 1.3, -0.6], s.rest.slice(j, j + 3));
      for (let k = 0; k < 3; k++) s.velocity[j + k]! += spin[k]!;
    }
    const rotated = response();
    for (let i = 0; i < 24; i++) expect(rotated.load[i]).toBeCloseTo(c.load[i]!, 10);
    expect(rotated.frictionPower).toBeCloseTo(c.frictionPower, 10);
  }
});
it('differentiates material projections, contact energy, capped slip, spin fitting and endpoint forces', () => {
  const dt = 0.001,
    h = 2e-8;
  for (const law of ['hooke', 'hertz'] as const) {
    const base = lines([1, 1], [0, 0.038], [0, 0.05]);
    const s = createAncfCable({
      ...base,
      nodes: base.nodes.map((p, i) =>
        i < 2
          ? { ...p, slope: [1, 0, i ? -0.012 : 0.012] }
          : { ...p, position: [p.position[0]! + 0.08, p.position[1]!, 0.038] }
      ),
      selfContact: { ...pressure, ...friction, law, automatic: { maxSpacing: 0.34 } },
    });
    const n = s.rest.length;
    const speed = law === 'hooke' ? 0.1 : 3;
    for (let i = 0; i < n; i++) s.velocity[i] = speed * Math.cos(0.7 * i);
    const K = Array.from({ length: n }, () => new Float64Array(n));
    const elastic = ancfCableResponse(s).selfContact!;
    const c = cablePairs(
      s,
      s.displacement,
      s.selfContact!,
      s.velocity,
      dt,
      1 / dt,
      (i, j, x) => (K[i]![j]! += x)
    );
    expect(c.points.some((p) => p.b.parameter === 0 || p.b.parameter === 1)).toBe(true);
    if (law === 'hertz') expect(c.points.some((p) => p.sliding)).toBe(true);
    let peak = 0,
      gradient = 0;
    // Position and rate are linked by backward Euler.
    const at = (delta: number) => {
      const u = s.displacement.map((x, j) => x + delta * Math.sin(j + 1));
      const v = s.velocity.map((x, j) => x + (delta * Math.sin(j + 1)) / dt);
      return cablePairs(s, u, s.selfContact!, v, dt, 1 / dt, () => {});
    };
    const plus = at(h),
      minus = at(-h);
    for (let i = 0; i < n; i++) {
      const product = K[i]!.reduce((sum, x, j) => sum + x * Math.sin(j + 1), 0);
      const numeric = (plus.load[i]! - minus.load[i]!) / (2 * h);
      peak = Math.max(peak, Math.abs(product + numeric));
      gradient -= elastic.load[i]! * Math.sin(i + 1);
    }
    expect(peak).toBeLessThan(0.0001);
    expect(gradient).toBeCloseTo((plus.pressureEnergy - minus.pressureEnergy) / (2 * h), 6);
  }
});
it('solves static line loading and predicts the implicit impact reaction in closed form', () => {
  const base = lines([1, 1], [0, 0.046]);
  const setup = {
    ...base,
    nodes: base.nodes.map((p, i) => ({
      ...p,
      fixed: i < 2 ? fixed : [true, true, false, true, true, true],
    })),
    elements: base.elements.map((e, i) => ({ ...e, lineLoad: [0, 0, i ? -10 : 0] })),
  };
  const d = createAncfCable(setup),
    s = createSparseAncfCable(setup);
  solveAncfCable(d);
  solveSparseAncfCable(s);
  for (const m of [d, s]) {
    expect(m.displacement[14]).toBeCloseTo(0.002, 10);
    expect(m.displacement[20]).toBeCloseTo(0.002, 10);
    expect(m.reaction[2]! + m.reaction[8]!).toBeCloseTo(10, 8);
  }
  const free = lines([1, 1], [0, 0.051]);
  const impact = {
    ...free,
    nodes: free.nodes.map((p, i) => ({ ...p, velocity: [0, 0, i < 2 ? 0 : -1, 0, 0, 0] })),
    selfContact: { ...pressure, normalDamping: 20, automatic },
  };
  const a = createAncfCable(impact),
    b = createSparseAncfCable(impact);
  const h = 0.002,
    k = 5000 + 20 / h;
  // Only half of this step closes the envelope. Damping is limited to
  // the actual penetration divided by h. Each free strand weighs 5 kg.
  const F = (k * 0.001) / (1 + (2 * k * h * h) / 5);
  expect(discoverAncfCablePairs(a).tests).toBe(0);
  stepAncfCable(a, h);
  stepSparseAncfCable(b, h);
  for (const m of [a, b]) {
    const c = m.lastSelfContact!;
    expect(c.load[14]! + c.load[20]!).toBeCloseTo(F, 8);
    expect(m.velocity[2]).toBeCloseTo((-h * F) / 5, 9);
    expect(m.velocity[14]).toBeCloseTo(-1 + (h * F) / 5, 9);
    expect(balance(m, c.load)).toBeLessThan(1e-9);
    expect(c.dampingPower).toBeGreaterThan(0);
  }
  for (let i = 0; i < 24; i++) expect(a.velocity[i]).toBeCloseTo(b.velocity[i]!, 9);
  const saved = structuredClone([b.displacement, b.velocity, b.lastSelfContact, b.time]);
  expect(() => stepAdaptive(b, 0.001, { initialStep: 0.0001, maxAttempts: 1 })).toThrow();
  expect([b.displacement, b.velocity, b.lastSelfContact, b.time]).toEqual(saved);
  expect(stepAdaptive(b, 0.00005, { relativeTolerance: 0.1 }).method).toBe('backward-euler');
}, 30000);
it('discovers hidden swept strikes and preserves the previous successful report', () => {
  const options = lines([1, 1], [0, 0.11]);
  const base = { ...options, nodes: options.nodes.map((p) => ({ ...p, fixed })) };
  for (const s of [createAncfCable(base), createSparseAncfCable(base)]) {
    const step = () =>
      s.type === 'ancf-cable' ? stepAncfCable(s, 0.001) : stepSparseAncfCable(s, 0.001);
    step();
    expect(s.lastSelfContact!.discovery!.candidates).toEqual([]);
    s.prescribed[14] = s.prescribed[20] = -0.25;
    expect(discoverAncfCablePairs(s, s.prescribed).candidates).toHaveLength(1);
    const state = () => [s.displacement, s.velocity, s.reaction, s.lastSelfContact, s.time];
    const saved = structuredClone(state());
    expect(step).toThrow(/swept cable/);
    expect(state()).toEqual(saved);
  }
});
it('validates line controls, filters and replay through JSON and YAML', () => {
  const base = lines([1, 1], [0, 0.04], [0, 0], {
    scope: 'between',
    maxSpacing: 0.25,
    elements: [0, 1],
    exclusionLength: 0.02,
  });
  for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
    const format = type === 'ancf-cable' ? 'json' : 'yaml';
    const s = loadContinuum(
      serializeContinuum({ version: 1, type, options: base }, format),
      format
    );
    if (s.type !== 'ancf-cable' && s.type !== 'sparse-ancf-cable') throw Error(s.type);
    expect(s.selfContact).toEqual(base.selfContact!);
    expect(discoverAncfCablePairs(s).tests).toBe(1);
    expect(() => discoverAncfCablePairs(s, new Float64Array(3))).toThrow();
    expect(() => discoverAncfCablePairs(s, new Float64Array(24).fill(Infinity))).toThrow();
  }
  for (const input of [
    null,
    {},
    { maxSpacing: 0 },
    { maxSpacing: 1e-15 },
    { maxSpacing: NaN },
    { ...automatic, elements: [] },
    { ...automatic, elements: [0, 0] },
    { ...automatic, elements: [2] },
    { ...automatic, scope: 'none' },
    { ...automatic, exclusionLength: -1 },
    { ...automatic, otherField: true },
  ])
    expect(() =>
      createAncfCable({
        ...base,
        selfContact: { ...pressure, automatic: input as AncfCableLineOptions },
      })
    ).toThrow();
  expect(() =>
    createAncfCable({
      ...base,
      selfContact: { ...pressure, automatic, pairs: [{ a: [0], b: [1] }] },
    })
  ).toThrow();
  expect(() =>
    discoverAncfCablePairs(createAncfCable({ nodes: base.nodes, elements: base.elements }))
  ).toThrow();
});
