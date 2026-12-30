import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  ancfBeamModes,
  sparseAncfBeamModes,
  createSparseAncfBeam,
  ancfBeamMoment,
  ancfBeamPoint,
  ancfBeamPointLoad,
  ancfBeamResponse,
  sparseAncfBeamResponse,
  solveAncfBeam,
  stepAncfBeam,
  stepSparseAncfBeam,
  solveSparseAncfBeam,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type AncfBeamOptions,
  type AncfBeamElement,
  type AncfBeam,
  type SparseAncfBeam,
} from '../src/index';

const element = {
  nodes: [0, 1],
  length: 1,
  width: 0.1,
  height: 0.08,
  density: 500,
  young: 1e6,
  poisson: 0.3,
};
function wire(properties: Partial<AncfBeamElement> = {}, clamp = true): AncfBeamOptions {
  return {
    nodes: [0, 1].map((t) => ({
      position: [t, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(clamp && t === 0),
    })),
    elements: [{ ...element, ...properties }],
  };
}
const capture = (s: AncfBeam | SparseAncfBeam) =>
  structuredClone([s.time, s.displacement, s.velocity, s.reaction, s.previousLoad]);
const max = (f: Float64Array) => Math.max(...Array.from(f, Math.abs));
it('recovers the axial strain, stress and force under uniform extension', () => {
  const s = createAncfBeam(wire());
  const stretch = 1.07;
  s.displacement[12] = s.displacement[3] = s.displacement[15] = stretch - 1;
  const p = ancfBeamPoint(s, 0, 0.28, -0.34, 0.47);
  const eps = (stretch ** 2 - 1) / 2;
  const shear = 1e6 / 2.6,
    lambda = (2 * shear * 0.3) / 0.4;
  expect(p.position[0]).toBeCloseTo(0.28 * stretch, 12);
  expect(p.strain[0]![0]).toBeCloseTo(eps, 12);
  expect(p.stress[1]![1]).toBeCloseTo(lambda * eps, 8);
  expect(p.stress[0]![0]).toBeCloseTo((lambda + 2 * shear) * eps, 8);
  expect(p.vonMises).toBeCloseTo(2 * shear * eps, 8);
  const r = ancfBeamResponse(s);
  expect(r.internal[12]).toBeCloseTo(0.008 * stretch * (lambda + 2 * shear) * eps, 8);
  expect(r.strainEnergy).toBeCloseTo(0.004 * (lambda + 2 * shear) * eps * eps, 9);
});
it('has exact section rotary inertia and the constrained, small-angle torsional stiffness', () => {
  const s = createAncfBeam(wire({ shearFactorY: 0.76, shearFactorZ: 0.83 }));
  const phi = 1e-6,
    omega = 2.7;
  s.displacement[19] = s.displacement[23] = Math.cos(phi) - 1;
  s.displacement[20] = Math.sin(phi);
  s.displacement[22] = -Math.sin(phi);
  for (const j of [0, 12]) {
    s.velocity[j + 8] = omega;
    s.velocity[j + 10] = -omega;
  }
  const r = ancfBeamResponse(s);
  const G = 1e6 / 2.6,
    area = 0.008,
    J = (area * (0.1 ** 2 + 0.08 ** 2)) / 12;
  const K = (G * area * (0.76 * 0.08 ** 2 + 0.83 * 0.1 ** 2)) / 12;
  expect(s.totalMass).toBeCloseTo(4, 12);
  expect(r.kinetic).toBeCloseTo(0.5 * 500 * J * omega * omega, 12);
  expect((2 * r.strainEnergy) / (phi * phi)).toBeCloseTo(K, 8);
  expect(ancfBeamMoment(s, 1, r.internal)[0]! / phi).toBeCloseTo(K, 8);
  expect(ancfBeamMoment(s, 0, r.internal)[0]! / phi).toBeCloseTo(-K, 8);
});
it('uses the complete material-point virtual work for off-axis force couples', () => {
  const s = createSparseAncfBeam(wire());
  const positive = ancfBeamPointLoad(s, 0, 1, 1, 0, [0, 0, 1.5]);
  const negative = ancfBeamPointLoad(s, 0, 1, -1, 0, [0, 0, -1.5]);
  s.load.set(positive.map((f, i) => f + negative[i]!));
  expect(s.load[20]).toBeCloseTo(0.15, 12);
  expect(s.load[14]).toBe(0);
  const result = solveSparseAncfBeam(s, { steps: 3, linear: { ordering: 'COLAMD' } });
  expect(result.linear.every((r) => r.factorNonzeros > 0)).toBe(true);
  expect(s.displacement[20]).toBeGreaterThan(0.01);
  const root = ancfBeamMoment(s, 0, s.reaction),
    end = ancfBeamMoment(s, 1);
  for (let k = 0; k < 3; k++) expect(root[k]! + end[k]!).toBeCloseTo(0, 8);
  const delta =
    ancfBeamPoint(s, 0, 1, 1, 0).position[2]! - ancfBeamPoint(s, 0, 1, -1, 0).position[2]!;
  expect(1.5 * delta).toBeCloseTo(
    s.load.reduce((sum, x, i) => sum + x * s.displacement[i]!, 0),
    11
  );
});
it('keeps an initially curved beam stress free under a rigid rotation and spin', () => {
  const setup = wire({ alphaDamp: 0.01, shearFactorY: 0.8 });
  const c = Math.cos(0.6),
    q = Math.sin(0.6);
  const s = createAncfBeam({
    ...setup,
    nodes: [
      setup.nodes[0]!,
      {
        position: [q / 0.6, (1 - c) / 0.6, 0],
        slope: [c, q, 0],
        directorY: [-q, c, 0],
        directorZ: [0, 0, 1],
      },
    ],
  });
  for (let i = 0; i < 24; i += 3) {
    const [x, y, z] = [s.rest[i]!, s.rest[i + 1]!, s.rest[i + 2]!];
    const shift = i % 12 === 0 ? 2 : 0;
    s.displacement.set([-y - x + shift, x - y, 0], i);
    s.velocity.set([0, -3 * z, 3 * x], i);
  }
  const response = ancfBeamResponse(s);
  expect(max(response.internal)).toBeLessThan(1e-10);
  expect(Math.abs(response.strainEnergy)).toBeLessThan(1e-22);
  expect(Math.abs(response.materialPower)).toBeLessThan(1e-22);
  expect(ancfBeamPoint(s, 0, 0.21, -0.4, 0.3).vonMises).toBeLessThan(1e-8);
});
it('differentiates strain energy, total internal force and the independent rate term', () => {
  const input = wire({ alphaDamp: 0.013, shearFactorY: 0.81, shearFactorZ: 0.73 });
  const d = createAncfBeam(input),
    s = createSparseAncfBeam(input);
  for (let i = 0; i < 24; i++) {
    d.displacement[i] = 0.032 * Math.sin(i * 0.67);
    d.velocity[i] = Math.cos(i * 0.81);
  }
  s.displacement.set(d.displacement);
  s.velocity.set(d.velocity);
  const r = ancfBeamResponse(d),
    p = sparseAncfBeamResponse(s),
    elastic = ancfBeamResponse(d, d.displacement, new Float64Array(24));
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 24; j++) {
      expect(p.tangent.get(i, j)).toBeCloseTo(r.tangent[i]![j]!, 10);
      expect(p.dampingMatrix.get(i, j)).toBeCloseTo(r.dampingMatrix[i]![j]!, 10);
      expect(elastic.tangent[i]![j]).toBeCloseTo(elastic.tangent[j]![i]!, 8);
    }
  const power = r.internal.reduce((w, x, i) => w + (x - elastic.internal[i]!) * d.velocity[i]!, 0);
  expect(r.materialPower).toBeCloseTo(power, 8);
  expect(r.materialPower).toBeGreaterThan(0);
  const h = 2e-6;
  let error = 0;
  for (let j = 0; j < 24; j++) {
    const shift = (a: number, b: number) => {
      const u = d.displacement.slice(),
        v = d.velocity.slice();
      u[j]! += a;
      v[j]! += b;
      return ancfBeamResponse(d, u, v);
    };
    const a = shift(h, 0),
      b = shift(-h, 0),
      c = shift(0, h),
      e = shift(0, -h);
    error = Math.max(
      error,
      Math.abs((a.strainEnergy - b.strainEnergy) / (2 * h) - elastic.internal[j]!)
    );
    for (let i = 0; i < 24; i++)
      error = Math.max(
        error,
        Math.abs((a.internal[i]! - b.internal[i]!) / (2 * h) - r.tangent[i]![j]!),
        Math.abs((c.internal[i]! - e.internal[i]!) / (2 * h) - r.dampingMatrix[i]![j]!)
      );
  }
  expect(error).toBeLessThan(0.00002);
}, 30000);
it('checks collapse on a longitudinal corner line and between axial quadrature points', () => {
  // Both transverse directions reverse. Their determinant (1−4t)²
  // is positive at all integration points but zero at t=1/4.
  const s = createAncfBeam(wire());
  s.displacement[19] = s.displacement[23] = -4;
  expect(() => ancfBeamResponse(s)).toThrow(/collapsed/);
  const corner = createSparseAncfBeam(wire());
  // det J = 1 - 21Y, positive on every Gauss station but negative at Y=0.05.
  corner.displacement[18] = -21;
  expect(() => sparseAncfBeamResponse(corner)).toThrow(/collapsed/);
  const setup = wire();
  expect(() =>
    createSparseAncfBeam({
      ...setup,
      nodes: [
        setup.nodes[0]!,
        { ...setup.nodes[1]!, directorY: [0, -3, 0], directorZ: [0, 0, -3] },
      ],
    })
  ).toThrow(/collapsed/);
});
it('advances gravity with consistent inertia in adaptive and ordinary dense and sparse solves', () => {
  const inputs = { ...wire({ alphaDamp: 0.001 }, false), gravity: [0, -9.81, 0] };
  const s = createSparseAncfBeam(inputs),
    d = createAncfBeam(inputs);
  expect(stepAdaptive(s, 0.005).method).toBe('sdirk2');
  stepAncfBeam(d, 0.005);
  for (const k of [1, 13]) {
    expect(s.displacement[k]).toBeCloseTo(-0.5 * 9.81 * 0.005 ** 2, 10);
    expect(d.displacement[k]).toBeCloseTo(-9.81 * 0.005 ** 2, 10);
    expect(s.velocity[k]).toBeCloseTo(-0.005 * 9.81, 10);
    expect(d.velocity[k]).toBeCloseTo(s.velocity[k]!, 10);
  }
}, 30000);
it('rolls back failed static, transient, prescribed and adaptive motion', () => {
  const d = createAncfBeam(wire()),
    s = createSparseAncfBeam(wire());
  for (const model of [d, s]) {
    model.load[20] = 0.8;
    const before = capture(model);
    expect(() => {
      if (model.type === 'ancf-beam') solveAncfBeam(model, { maxIterations: 1 });
      else solveSparseAncfBeam(model, { maxIterations: 1 });
    }).toThrow();
    expect(capture(model)).toEqual(before);
    expect(() => {
      if (model.type === 'ancf-beam') stepAncfBeam(model, 0.01, { maxIterations: 1 });
      else stepSparseAncfBeam(model, 0.01, { maxIterations: 1 });
    }).toThrow();
    expect(capture(model)).toEqual(before);
    expect(() => stepAdaptive(model, 0.001, { initialStep: 0.0005, maxAttempts: 1 })).toThrow();
    expect(capture(model)).toEqual(before);
  }
  const setup = wire();
  const fixed = createSparseAncfBeam({
    ...setup,
    nodes: setup.nodes.map((p) => ({ ...p, fixed: Array<boolean>(12).fill(true) })),
  });
  fixed.prescribed[19] = fixed.prescribed[23] = -1.5;
  const before = capture(fixed);
  expect(() => stepSparseAncfBeam(fixed, 0.002, { steps: 4 })).toThrow(/collapsed/);
  expect(capture(fixed)).toEqual(before);
}, 30000);
it('loads both scenario forms and rejects nonphysical inputs', () => {
  const setup = wire({ materialFrame: 'chrono-10', alphaDamp: 0.01 });
  for (const type of ['ancf-beam', 'sparse-ancf-beam'] as const) {
    const format = type === 'ancf-beam' ? 'yaml' : 'json';
    const m = loadContinuum(
      serializeContinuum({ version: 1, type, options: setup }, format),
      format
    );
    if (m.type !== 'ancf-beam' && m.type !== 'sparse-ancf-beam') throw Error(m.type);
    expect(m.elements[0]!.materialFrame).toBe('chrono-10');
    expect(m.elements[0]!.alphaDamp).toBe(0.01);
    expect(() => ancfBeamPoint(m, 0, 0.1, -1.1)).toThrow();
    expect(() => ancfBeamMoment(m, 2)).toThrow();
    expect(() => ancfBeamPointLoad(m, 0, 0.1, 0, 0, [1, 2])).toThrow();
  }
  for (const bad of [
    { width: 0 },
    { nodes: [0, 0] },
    { alphaDamp: -0.2 },
    { shearFactorY: 0 },
    { poisson: 0.5 },
    { density: Infinity },
  ])
    expect(() => createAncfBeam(wire(bad))).toThrow();
  expect(() =>
    createAncfBeam({ ...setup, nodes: [setup.nodes[0]!, { ...setup.nodes[1]!, fixed: [true] }] })
  ).toThrow();
});

it('converges to the clamped-free torsional wave frequency with consistent rotary inertia', () => {
  const wave = Math.sqrt(1e6 / (2.6 * 500));
  let previous = Infinity;
  for (const n of [1, 2, 4, 8, 16]) {
    // Only Yz and Zy may move. Equal transverse dimensions make
    // the antisymmetric mode a pure twist of a rigid section.
    const nodes = Array.from({ length: n + 1 }, (_, i) => ({
      ...wire().nodes[0]!,
      position: [i / n, 0, 0],
      fixed: Array.from({ length: 12 }, (_, k) => i === 0 || (k !== 8 && k !== 10)),
    }));
    const elements = Array.from({ length: n }, (_, i) => ({
      ...element,
      nodes: [i, i + 1],
      length: 1 / n,
      height: 0.1,
      alphaDamp: 0.02,
    }));
    const model = createSparseAncfBeam({ nodes, elements });
    const result = sparseAncfBeamModes(model, 1);
    expect(result.report.converged).toBe(true);
    const mode = result.modes[0]!;
    const c = Math.cos(Math.PI / (2 * n));
    const predicted = (wave * n * Math.sqrt((6 * (1 - c)) / (2 + c))) / (2 * Math.PI);
    expect(mode.frequency).toBeCloseTo(predicted, 7);
    expect(mode.shape[12 * n + 8]! + mode.shape[12 * n + 10]!).toBeCloseTo(0, 6);
    if (n <= 4) {
      const dense = ancfBeamModes(createAncfBeam({ nodes, elements }));
      expect(dense[0]!.frequency).toBeCloseTo(mode.frequency, 8);
    }
    const error = Math.abs((4 * mode.frequency) / wave - 1);
    expect(error).toBeLessThan(previous / 3);
    previous = error;
  }
  expect(previous).toBeLessThan(0.00041);
}, 30000);
