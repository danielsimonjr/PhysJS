import { it, expect } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  closestAncfCablePair,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  stepAdaptive,
  createAncfCableCoupling,
  stepCoupledAncfCable,
  createWorld,
  addBody,
  serializeContinuum,
  loadContinuum,
  type AncfCableOptions,
  type AncfCableSelfContact,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';
import { cablePairs } from '../src/continuum/ancf-self';

type AnyCable = AncfCable | SparseAncfCable;
const E = {
  young: 1e5,
  area: 0.01,
  inertia: 0.0001,
  density: 500,
  length: 1,
  reference: 'chrono-10' as const,
};
const normal = { normalStiffness: 5000, cableRadius: 0.025 };
const friction = { normalDamping: 20, shearDamping: 5, friction: 0.25 };
const contact = { ...normal, pairs: [{ a: [0], b: [1] }] };
const node = (position: number[], slope: number[]) => ({ position, slope });
// Both curves have unit material length. Their z coordinates
// bound the gap from below, with equality only at the intended crossing.
function curves(overrides: Partial<AncfCableSelfContact> = {}): AncfCableOptions {
  const nodes = [0, 1].map((t) =>
    node(
      [t * (0.8 + 0.6 * t - 0.4 * t * t), 0.6 * t * (1 - t), -0.12 * (t - 0.37) ** 2],
      [0.8 + 1.2 * t * (1 - t), 0.6 * (1 - 2 * t), -0.24 * (t - 0.37)]
    )
  );
  for (const t of [0, 1]) {
    const s = t - 0.33986;
    nodes.push(
      node([0.3578788 + 0.22 * s * s, t - 0.2, 0.04 + 0.23 * s * s], [0.44 * s, 1, 0.46 * s])
    );
  }
  return {
    nodes,
    elements: [
      { ...E, nodes: [0, 1] },
      { ...E, nodes: [2, 3] },
    ],
    selfContact: { ...contact, ...overrides },
  };
}
function straight(
  angle = Math.PI / 2,
  z = 0.04,
  x = 0.37,
  config: Partial<AncfCableSelfContact> = {}
): AncfCableOptions {
  const slope = [Math.cos(angle), Math.sin(angle), 0];
  return {
    ...curves(config),
    nodes: [
      node([0, 0, 0], [1, 0, 0]),
      node([1, 0, 0], [1, 0, 0]),
      ...[0, 1].map((t) => node([x + slope[0]! * (t - 0.43), slope[1]! * (t - 0.43), z], slope)),
    ],
  };
}
const cross = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return a[j]! * b[k]! - b[j]! * a[k]!;
  });
function totals(s: AnyCable, f: ArrayLike<number>) {
  const force = [0, 0, 0],
    moment = [0, 0, 0];
  for (let i = 0; i < s.rest.length; i += 3) {
    const p = [0, 1, 2].map((j) => s.rest[i + j]! + s.displacement[i + j]!);
    const m = cross(p, [f[i]!, f[i + 1]!, f[i + 2]!]);
    for (let j = 0; j < 3; j++) {
      if (i % 6 === 0) force[j]! += f[i + j]!;
      moment[j]! += m[j]!;
    }
  }
  return [...force, ...moment];
}
const snapshot = (m: AnyCable) =>
  structuredClone([
    m.displacement,
    m.velocity,
    m.reaction,
    m.previousLoad,
    m.lastContact,
    m.lastSelfContact,
    m.time,
  ]);
it('finds an interior crossing on both cubic spans and distinguishes it from the chords', () => {
  const model = createAncfCable(curves());
  const closest = closestAncfCablePair(model, [0], [1]);
  expect(closest.distance).toBeCloseTo(0.04, 12);
  expect(closest.a.parameter).toBeCloseTo(0.37, 12);
  expect(closest.b.parameter).toBeCloseTo(0.33986, 12);
  const response = ancfCableResponse(model);
  const c = response.selfContact!,
    hit = c.points[0]!;
  expect(hit.a.force[2]).toBeCloseTo(-50, 10);
  expect(hit.b.force[2]).toBeCloseTo(50, 10);
  expect(response.potential).toBeCloseTo(0.25, 12);
  expect(c.pressureEnergy).toBeCloseTo(0.25, 12);
  const t = 0.37;
  expect(c.load[5]).toBeCloseTo(-50 * t * (1 - t) ** 2, 10);
  for (let i = 0; i < 24; i++) {
    expect(response.internal[i]).toBeCloseTo(-c.load[i]!, 10);
    for (let j = 0; j < 24; j++)
      expect(response.tangent[i]![j]).toBeCloseTo(response.tangent[j]![i]!, 8);
  }
});
it('compares separated stationary points instead of selecting the one nearest a midpoint seed', () => {
  const options = straight();
  const nodes = [...options.nodes.slice(0, 2)];
  for (const t of [0, 1]) {
    const x = t - 0.13,
      y = t - 0.41,
      z = t - 0.8;
    nodes.push(
      node([t, 2 * x * y * z, 0.04 + 0.2 * z * z], [1, 2 * (x * y + y * z + z * x), 0.4 * z])
    );
  }
  const s = createSparseAncfCable({ ...options, nodes });
  const p = closestAncfCablePair(s, [1], [0]);
  expect(p.a.parameter).toBeCloseTo(0.8, 10);
  expect(p.b.parameter).toBeCloseTo(0.8, 10);
  expect(p.distance).toBeCloseTo(0.04, 11);
  expect(sparseAncfCableResponse(s).selfContact!.points[0]!.normalForce).toBeCloseTo(50, 8);
});
it('resolves a folded strand and another crossing simultaneously with additive support reactions', () => {
  const setup = straight();
  const fixed = Array<boolean>(6).fill(true);
  const nodes = [
    ...setup.nodes,
    node([0.71, -0.5, -0.042], [0, 1, 0]),
    node([0.71, 0.5, -0.042], [0, 1, 0]),
  ].map((p) => ({ ...p, fixed }));
  const elements = [
    [0, 1],
    [1, 2],
    [2, 3],
    [4, 5],
  ].map((ids) => ({ ...E, nodes: ids }));
  const model = createAncfCable({
    nodes,
    elements,
    selfContact: {
      ...normal,
      pairs: [
        { a: [0], b: [2] },
        { a: [0], b: [3] },
      ],
    },
  });
  solveAncfCable(model);
  const report = model.lastSelfContact!;
  expect(report.points).toHaveLength(2);
  expect(report.points[0]!.b.force[2]).toBeCloseTo(50, 9);
  expect(report.points[1]!.b.force[2]).toBeCloseTo(-40, 9);
  expect(model.reaction[2]! + model.reaction[8]!).toBeCloseTo(10, 9);
  for (const x of totals(model, model.reaction)) expect(x).toBeCloseTo(0, 8);
});
it('agrees with two guided beams and a normal spring in series', () => {
  const h = 1e-6;
  const fixed = [true, true, true, true, true, true],
    guided = [true, true, false, true, true, true];
  const nodes = [
    { ...node([-1, 0, 0], [1, 0, 0]), fixed },
    { ...node([0, 0, 0], [1, 0, 0]), fixed: guided },
    { ...node([0, -1, 0.05 - h], [0, 1, 0]), fixed },
    { ...node([0, 0, 0.05 - h], [0, 1, 0]), fixed: guided },
  ];
  const options = { ...straight(), nodes };
  const dense = createAncfCable(options),
    sparse = createSparseAncfCable(options);
  solveAncfCable(dense);
  solveSparseAncfCable(sparse);
  const F = h / (1 / 5000 + 2 / 120);
  for (const s of [dense, sparse]) {
    expect(s.lastSelfContact!.points[0]!.normalForce).toBeCloseTo(F, 10);
    expect(s.displacement[8]).toBeCloseTo(-F / 120, 11);
    expect(s.displacement[20]).toBeCloseTo(F / 120, 11);
  }
});
it('balances the slope couples and slip work under motion and a superposed rigid spin', () => {
  for (const input of [curves(friction), straight(0.14, 0.04, 0.37, friction)]) {
    const s = createAncfCable(input);
    s.velocity.set([2, -0.7, -0.3, 0, 0, 0], 12);
    s.velocity.set([2, -0.7, -0.3, 0, 0, 0], 18);
    const evaluate = () => ancfCableResponse(s, s.displacement, s.velocity, 0.001).selfContact!;
    const report = evaluate();
    for (const x of totals(s, report.load)) expect(x).toBeCloseTo(0, 9);
    const power = report.load.reduce((v, f, i) => v + f * s.velocity[i]!, 0);
    expect(report.frictionPower).toBeGreaterThan(0);
    expect(report.dampingPower).toBeCloseTo(1.8, 10);
    expect(power).toBeCloseTo(-0.3 * 50 - report.frictionPower - report.dampingPower, 9);
    for (let i = 0; i < 24; i += 3) {
      const spin = cross([0.8, 1.5, -0.7], s.rest.slice(i, i + 3));
      for (let j = 0; j < 3; j++) s.velocity[i + j]! += spin[j]!;
    }
    const turned = evaluate();
    for (let j = 0; j < 24; j++) expect(turned.load[j]).toBeCloseTo(report.load[j]!, 9);
    expect(turned.frictionPower).toBeCloseTo(report.frictionPower, 9);
  }
});
it('differentiates moving crossing coordinates, capped slip, near-parallel rotation and edge loads', () => {
  const dt = 0.001,
    h = 2e-8;
  for (const options of [
    curves({ ...friction, shearStiffness: 2500 }),
    curves({ ...friction, law: 'hertz' }),
    straight(0.14, 0.04, 0.37, friction),
    straight(Math.PI / 2, 0.04, -0.012, friction),
  ]) {
    const m = createAncfCable(options);
    const law = m.selfContact!;
    const K = Array.from({ length: 24 }, () => new Float64Array(24));
    for (let i = 0; i < 24; i++)
      m.velocity[i] = Math.sin(i * 0.71) * (law.law === 'hertz' ? 4 : 0.7);
    cablePairs(m, m.displacement, law, m.velocity, dt, 1 / dt, (i, j, x) => (K[i]![j]! += x));
    let peak = 0;
    for (const j of [0, 1, 2, 5, 8, 9, 12, 13, 14, 16, 19, 20, 23]) {
      const at = (delta: number) => {
        const u = m.displacement.slice(),
          v = m.velocity.slice();
        u[j]! += delta;
        v[j]! += delta / dt;
        return cablePairs(m, u, law, v, dt, 1 / dt, () => {}).load;
      };
      const a = at(h),
        b = at(-h);
      for (let i = 0; i < 24; i++)
        peak = Math.max(peak, Math.abs(K[i]![j]! + (a[i]! - b[i]!) / (2 * h)));
    }
    expect(peak).toBeLessThan(0.004);
  }
}, 30000);
it('balances linear and angular impulses at the implicit endpoint across dense and sparse dynamics', () => {
  const base = straight(0.93, 0.046, 0.37, friction);
  const nodes = base.nodes.map((p, i) => ({
    ...p,
    velocity: i < 2 ? [0, 0, 0, 0, 0, 0] : [1.2, -0.24, -0.1, 0, 0, 0],
  }));
  const d = createAncfCable({ ...base, nodes }),
    s = createSparseAncfCable({ ...base, nodes });
  const momentum = (m: AnyCable) => totals(m, m.massMatrix.matvec(Array.from(m.velocity)));
  const initial = momentum(d);
  const old = d.massMatrix.matvec(Array.from(d.velocity));
  const before = snapshot(d);
  expect(() => stepAncfCable(d, 0.004, { maxIterations: 1 })).toThrow();
  expect(snapshot(d)).toEqual(before);
  stepAncfCable(d, 0.001);
  const r = stepSparseAncfCable(s, 0.001, { linear: { ordering: 'COLAMD' } });
  expect(r.linear.every((x) => x.factorNonzeros !== undefined)).toBe(true);
  expect(s.lastSelfContact!.frictionPower).toBeGreaterThan(0);
  for (const model of [s, d]) {
    const after = momentum(model);
    const impulse = model.massMatrix.matvec(Array.from(model.velocity)).map((p, i) => p - old[i]!);
    // Backward Euler balances moments at q1. Angular momentum about the
    // origin additionally changes by the discrete transport term h v1 × p0.
    for (const value of totals(model, impulse)) expect(value).toBeCloseTo(0, 8);
    const transport = [0, 0, 0];
    for (let j = 0; j < 24; j += 3) {
      const term = cross(model.velocity.slice(j, j + 3), old.slice(j, j + 3));
      for (let k = 0; k < 3; k++) transport[k]! += 0.001 * term[k]!;
    }
    for (let k = 0; k < 3; k++) {
      expect(after[k]).toBeCloseTo(initial[k]!, 8);
      expect(after[k + 3]).toBeCloseTo(initial[k + 3]! + transport[k]!, 8);
    }
  }
  for (let i = 0; i < 24; i++) expect(s.velocity[i]).toBeCloseTo(d.velocity[i]!, 8);
  const accepted = snapshot(s);
  expect(() => stepAdaptive(s, 0.002, { initialStep: 0.0005, maxAttempts: 1 })).toThrow();
  expect(snapshot(s)).toEqual(accepted);
  expect(stepAdaptive(s, 0.00005, { relativeTolerance: 0.05 }).method).toBe('backward-euler');
  expect(s.lastSelfContact!.points[0]!.depth).not.toBe(d.lastSelfContact!.points[0]!.depth);
  expect(() => stepAdaptive(s, 0.001, { method: 'sdirk2' })).toThrow(/backward Euler/);
}, 30000);
it('detects a swept strike during support motion without committing the failed substep', () => {
  const p = straight(Math.PI / 2, 0.12);
  const nodes = p.nodes.map((v, i) => ({
    ...v,
    fixed: Array<boolean>(6).fill(true),
    prescribed: [0, 0, i < 2 ? 0 : -0.32, 0, 0, 0],
  }));
  for (const make of [createAncfCable, createSparseAncfCable]) {
    const m = make({ ...p, nodes });
    const before = snapshot(m);
    expect(() => {
      if (m.type === 'ancf-cable') stepAncfCable(m, 0.01);
      else stepSparseAncfCable(m, 0.01);
    }).toThrow(/swept cable/);
    expect(snapshot(m)).toEqual(before);
  }
});
it('commits crossing loads together with sphere reactions or rolls back both histories', () => {
  const p = straight(),
    center = [0.13, 0, 0.065];
  const m = createSparseAncfCable({
    ...p,
    nodes: p.nodes.map((n) => ({ ...n, fixed: Array<boolean>(6).fill(true) })),
    sphereContact: { ...normal, spheres: [{ radius: 0.05, center, elements: [0] }] },
  });
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const body = addBody(world, {
    type: 'dynamic',
    position: center,
    mass: 0.25,
    inertia: [1, 1, 1],
  });
  const c = createAncfCableCoupling(world, m, [{ body, sphere: 0 }]);
  const first = stepCoupledAncfCable(c, 0.001);
  expect(m.lastSelfContact!.points[0]!.normalForce).toBeCloseTo(50, 10);
  for (let i = 0; i < 3; i++)
    expect(m.lastContact!.points[0]!.force[i]).toBeCloseTo(first.loads[0]!.force[i]!, 10);
  for (let i = 0; i < 24; i++)
    expect(m.reaction[i]! + m.lastContact!.load[i]! + m.lastSelfContact!.load[i]!).toBeCloseTo(
      0,
      8
    );
  const saved = snapshot(m);
  expect(() => stepCoupledAncfCable(c, 0.001, { maxIterations: 1 })).toThrow(/converge/);
  expect(world.time).toBeCloseTo(0.001, 10);
  expect(snapshot(m)).toEqual(saved);
}, 30000);
it('validates patches, rejects nonisolated contact and preserves scenarios', () => {
  const opts = straight(Math.PI / 2, 0.04, 0.37, { ...friction, shearStiffness: 1200 });
  const adjacent = { ...opts, elements: [...opts.elements, { ...E, nodes: [1, 2] }] };
  for (const pairs of [
    [],
    [{ a: [0], b: [0] }],
    [{ a: [0], b: [2] }],
    [{ a: [0, 1], b: [2] }],
    [
      { a: [0], b: [1] },
      { a: [1], b: [0] },
    ],
    [{ a: [0], b: [3] }],
    [{ a: [0], b: [] }],
    [{ a: [0, 0], b: [1] }],
  ])
    expect(() => createAncfCable({ ...adjacent, selfContact: { ...contact, pairs } })).toThrow();
  for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
    const format = type === 'ancf-cable' ? 'json' : 'yaml';
    const s = loadContinuum(
      serializeContinuum({ version: 1, type, options: opts }, format),
      format
    );
    if (s.type !== 'ancf-cable' && s.type !== 'sparse-ancf-cable') throw Error(s.type);
    expect(s.selfContact).toEqual(opts.selfContact!);
    expect(() => stepAdaptive(s, 0.001)).toThrow(/fixed time/);
  }
  const parallel = createAncfCable(straight(0));
  expect(() => ancfCableResponse(parallel)).toThrow(/Non-isolated/);
  expect(() => closestAncfCablePair(parallel, [0], [2])).toThrow(/indices/);
  expect(() => ancfCableResponse(createAncfCable(straight(Math.PI / 2, 0.001)))).toThrow(
    /penetration/
  );
});
