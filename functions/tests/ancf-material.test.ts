import { it, expect } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  ancfCableSection,
  solveSparseAncfCable,
  solveAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  stepAdaptive,
  AdaptiveStepError,
  loadContinuum,
  serializeContinuum,
  type AncfCableReference,
  type AncfCableOptions,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';

function sample(reference: AncfCableReference, alphaDamp = 0.025, straight = false) {
  return {
    nodes: [
      {
        position: [0, 0, 0],
        slope: straight ? [1, 0, 0] : [0.8, 0.6, 0],
        fixed: Array<boolean>(6).fill(true),
      },
      { position: [1, 0, 0], slope: straight ? [1, 0, 0] : [0.8, -0.6, 0] },
    ],
    elements: [
      {
        nodes: [0, 1],
        young: 1e5,
        density: 500,
        area: 0.01,
        inertia: 0.0001,
        reference,
        alphaDamp,
      },
    ],
  };
}
function rotated(m: AncfCable) {
  for (let j = 0; j < 12; j += 3) {
    const x = m.rest[j]!,
      y = m.rest[j + 1]!;
    m.displacement[j] = -y - x;
    m.displacement[j + 1] = x - y;
    if (j % 6 === 0) m.displacement[j + 2] = 3;
    // Rotation rate about the spatial z axis plus a translation.
    m.velocity.set([-x, -y, 0], j);
    if (j % 6 === 0) m.velocity[j + 2] = 1;
  }
  return ancfCableResponse(m);
}
it('distinguishes prestrain, intrinsic curvature and the Chrono fixed setup force', () => {
  const prestrained = createAncfCable(sample('straight'));
  const objective = createAncfCable(sample('initial-strain'));
  const legacy = createAncfCable(sample('chrono-10'));
  expect(ancfCableResponse(prestrained).strainEnergy).toBeGreaterThan(1);
  expect(ancfCableResponse(objective).strainEnergy).toBe(0);
  expect(ancfCableResponse(legacy).potential).toBe(0);
  expect(ancfCableResponse(legacy).internal.every((x) => x === 0)).toBe(true);
  const stress = ancfCableSection(objective, 0, 0.5);
  expect(stress.referenceStrain).toBeCloseTo(0.105, 13);
  expect(stress.referenceCurvature).toBeCloseTo(1.2 / 1.21, 13);
  expect(stress.axialForce).toBe(0);
  expect(stress.bendingMoment).toBeCloseTo(0, 13);
  const a = rotated(objective),
    b = rotated(legacy);
  expect(a.materialPower).toBeLessThan(1e-22);
  expect(a.strainEnergy).toBeLessThan(1e-22);
  expect(Math.hypot(...a.internal)).toBeLessThan(1e-10);
  expect(b.internal[0]).toBeCloseTo(75.19243415964547, 10);
  expect(b.internal[1]).toBeCloseTo(-75.19243415964556, 10);
  expect(b.materialPower).toBeLessThan(1e-22);
});
it('recovers the analytical Kelvin–Voigt tension and ignores transverse rates at zero curvature', () => {
  const s = createAncfCable(sample('straight', 0.01, true));
  for (const k of [3, 6, 9]) {
    s.displacement[k] = 0.1;
    s.velocity[k] = 0.3;
  }
  const section = ancfCableSection(s, 0, 0.4);
  expect(section.strainRate).toBeCloseTo(0.33, 13);
  expect(section.viscousAxialForce).toBeCloseTo(3.3, 11);
  const a = ancfCableResponse(s);
  expect(a.dampingForce[6]).toBeCloseTo(3.63, 11);
  expect(a.internal[6]).toBeCloseTo(119.13, 11);
  expect(a.materialPower).toBeCloseTo(1.089, 11);
  s.velocity.fill(0);
  s.velocity[7] = 1;
  expect(ancfCableResponse(s).materialPower).toBe(0);
  expect(ancfCableSection(s, 0, 0.25).curvatureRate).toBe(0);
  s.displacement.fill(0);
  s.displacement[7] = 0.01;
  expect(ancfCableResponse(s).materialPower).toBeGreaterThan(1.2);
});
for (const reference of ['straight', 'initial-strain', 'chrono-10'] as const)
  it('differentiates both tangents and the elastic potential with ' + reference, () => {
    const p = sample(reference),
      s = createAncfCable(p);
    const u = s.displacement,
      v = s.velocity;
    u.set([-0.06, 0.15, -0.12, 0.05, 0.1, -0.2], 6);
    v.set([0.3, 0.1, -0.7, -0.16, 0.5, 0.2, -0.5, 1, 0.2, 0.5, -1, 0.34]);
    const base = ancfCableResponse(s),
      sparse = sparseAncfCableResponse(createSparseAncfCable(p), u, v);
    expect(base.materialPower).toBeGreaterThan(0);
    expect(base.materialPower).toBeCloseTo(
      base.dampingForce.reduce((sum, f, i) => sum + f * v[i]!, 0),
      10
    );
    let asymmetry = 0,
      err = 0,
      errD = 0;
    const h = 1e-6;
    for (let j = 0; j < 12; j++) {
      const pos = u.slice(),
        neg = u.slice(),
        vp = v.slice(),
        vn = v.slice();
      pos[j]! += h;
      neg[j]! -= h;
      vp[j]! += h;
      vn[j]! -= h;
      const a = ancfCableResponse(s, pos),
        b = ancfCableResponse(s, neg);
      const c = ancfCableResponse(s, u, vp),
        d = ancfCableResponse(s, u, vn);
      expect((a.potential - b.potential) / (2 * h)).toBeCloseTo(
        base.internal[j]! - base.dampingForce[j]!,
        6
      );
      for (let i = 0; i < 12; i++) {
        const K = base.tangent[i]![j]!;
        const D = base.dampingMatrix![i]![j]!;
        asymmetry = Math.max(asymmetry, Math.abs(K - base.tangent[j]![i]!));
        err = Math.max(err, Math.abs((a.internal[i]! - b.internal[i]!) / (2 * h) - K));
        errD = Math.max(errD, Math.abs((c.internal[i]! - d.internal[i]!) / (2 * h) - D));
        expect(K).toBeCloseTo(sparse.tangent.get(i, j), 10);
        expect(D).toBeCloseTo(sparse.dampingMatrix!.get(i, j), 10);
        expect(D).toBe(base.dampingMatrix![j]![i]!);
      }
    }
    expect(asymmetry).toBeGreaterThan(0.1);
    expect(err).toBeLessThan(1e-5);
    expect(errD).toBeLessThan(1e-6);
    const g = ancfCableSection(s, 0, 0.38);
    u.set(u.map((x, i) => x + h * v[i]!));
    const shifted = ancfCableSection(s, 0, 0.38);
    expect((shifted.strain - g.strain) / h).toBeCloseTo(g.strainRate, 4);
    expect((shifted.curvature - g.curvature) / h).toBeCloseTo(g.curvatureRate, 4);
  });

function capture(m: AncfCable | SparseAncfCable) {
  return structuredClone([
    m.time,
    m.displacement,
    m.velocity,
    m.reaction,
    m.load,
    m.previousLoad,
    m.initialBalance,
  ]);
}
function planar(): AncfCableOptions {
  const p = sample('initial-strain');
  return {
    ...p,
    nodes: [
      p.nodes[0]!,
      {
        ...p.nodes[1]!,
        fixed: [false, false, true, false, false, true],
        load: [0, -2, 0, 0, 0, 0],
      },
    ],
  };
}
it('loads and releases a naturally curved cable and uses sparse LU in rate-dependent dynamics', () => {
  const p = planar();
  const a = createAncfCable(p),
    b = createSparseAncfCable(p);
  solveAncfCable(a, { steps: 4 });
  solveSparseAncfCable(b, { steps: 4 });
  const initial = ancfCableResponse(a).potential;
  expect(initial).toBeGreaterThan(0);
  expect(a.displacement[7]).toBeLessThan(0);
  a.load.fill(0);
  b.load.fill(0);
  stepAncfCable(a, 0.02, { steps: 10 });
  const report = stepSparseAncfCable(b, 0.02, { steps: 10, linear: { ordering: 'COLAMD' } });
  expect(report.linear.length).toBeGreaterThan(0);
  expect(
    report.linear.every((r) => r.factorNonzeros !== undefined && r.residual <= r.tolerance)
  ).toBe(true);
  const response = sparseAncfCableResponse(b);
  expect(response.potential + response.kinetic).toBeLessThan(initial);
  expect(response.materialPower).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++) {
    expect(b.velocity[i]).toBeCloseTo(a.velocity[i]!, 9);
    expect(b.displacement[i]).toBeCloseTo(a.displacement[i]!, 11);
  }
  solveSparseAncfCable(b, { steps: 4 });
  expect(Math.hypot(...b.displacement)).toBeLessThan(1e-8);
});
it('preserves trial rates and balance only for accepted work in YAML and JSON models', () => {
  for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
    const options = sample('chrono-10');
    const format = type === 'ancf-cable' ? 'json' : 'yaml';
    const m = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
    expect(m.type).toBe(type);
    if (m.type !== 'ancf-cable' && m.type !== 'sparse-ancf-cable') throw new Error(m.type);
    expect(m.elements[0]!.alphaDamp).toBe(0.025);
    expect(m.initialBalance).toBeDefined();
    m.load.set([1, -2, 1], 6);
    const accepted = stepAdaptive(m, 0.001, { relativeTolerance: 0.005 });
    expect(accepted.accepted).toBeGreaterThan(0);
    expect(m.displacement[7]).toBeLessThan(0);
    m.load[7] = -100;
    const snapshot = capture(m);
    expect(() => stepAdaptive(m, 0.01, { initialStep: 0.005, maxAttempts: 1 })).toThrow(
      AdaptiveStepError
    );
    expect(capture(m)).toEqual(snapshot);
    const options2 = { maxIterations: 1, steps: 3 };
    expect(() =>
      m.type === 'ancf-cable'
        ? stepAncfCable(m, 0.03, options2)
        : stepSparseAncfCable(m, 0.03, options2)
    ).toThrow();
    expect(capture(m)).toEqual(snapshot);
  }
}, 180000);
it('uses the actual constrained strain rate in backward Euler reactions', () => {
  const p = sample('straight', 0.025, true);
  const options = {
    ...p,
    nodes: p.nodes.map((n) => ({ ...n, fixed: Array<boolean>(6).fill(true) })),
  };
  for (const s of [createAncfCable(options), createSparseAncfCable(options)]) {
    for (const k of [3, 6, 9]) s.prescribed[k] = 0.01;
    if (s.type === 'ancf-cable') stepAncfCable(s, 0.1);
    else stepSparseAncfCable(s, 0.1);
    const force = 1.01 * 1000 * ((1.01 ** 2 - 1) / 2 + 0.025 * 1.01 * 0.1);
    const inertia = s.massMatrix.matvec(Array.from(s.velocity, (v) => v / 0.1));
    expect(s.reaction[6]! - inertia[6]!).toBeCloseTo(force, 10);
    expect(s.reaction[0]! - inertia[0]!).toBeCloseTo(-force, 10);
  }
});
it('rejects unresolvable intrinsic bending and invalid material data', () => {
  const p = sample('initial-strain');
  const s = createAncfCable(p);
  const u = s.displacement.slice();
  u[3] = u[9] = 0.2;
  u[4] = -0.6;
  u[10] = 0.6;
  expect(() => ancfCableResponse(s, u)).toThrow(/bending direction/);
  expect(() => ancfCableResponse(s, s.displacement, new Float64Array(11))).toThrow();
  for (const input of [
    { alphaDamp: -1 },
    { alphaDamp: Infinity },
    { reference: 'wrong' },
    { reference: null },
  ])
    expect(() =>
      createAncfCable({ ...p, elements: [{ ...p.elements[0]!, ...input }] } as AncfCableOptions)
    ).toThrow();
});
it('constructs moving and mixed-reference elements through the scenario codec', () => {
  const p = sample('initial-strain');
  const v = [0, -0.8, 0, 0.2, 0, 0.1];
  const input = {
    ...p,
    nodes: [
      p.nodes[0]!,
      { ...p.nodes[1]!, velocity: v },
      { position: [2, 0, 0], slope: [1, 0, 0] },
    ],
    elements: [
      ...p.elements,
      { ...p.elements[0]!, nodes: [1, 2], reference: 'chrono-10' as const },
    ],
  };
  const m = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-cable', options: input }, 'yaml'),
    'yaml'
  );
  if (m.type !== 'ancf-cable') throw Error(m.type);
  const a = ancfCableResponse(m);
  const individual = createAncfCable({ ...p, nodes: input.nodes.slice(0, 2) });
  expect(Array.from(m.velocity.slice(6, 12))).toEqual(v);
  const b = ancfCableResponse(individual);
  for (let i = 0; i < 12; i++) expect(a.internal[i]).toBeCloseTo(b.internal[i]!, 10);
  expect(Math.hypot(...a.internal.slice(12))).toBeLessThan(1e-11);
  expect(a.materialPower).toBeGreaterThan(b.materialPower);
  expect(() =>
    createAncfCable({ ...p, nodes: [p.nodes[0]!, { ...p.nodes[1]!, velocity: [1, 0, 0] }] })
  ).toThrow();
});
