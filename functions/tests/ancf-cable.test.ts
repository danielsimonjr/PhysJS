import { it, expect } from 'bun:test';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableSection,
  ancfCablePointLoad,
  ancfCableResponse,
  sparseAncfCableResponse,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepAdaptive,
  AdaptiveStepError,
  serializeContinuum,
  loadContinuum,
  type AncfCable,
  type SparseAncfCable,
} from '../src/index';

const clamped = Array<boolean>(6).fill(true);
function beam(n = 1, L = 1, fixed = false) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(i * L) / n, 0, 0],
      slope: [1, 0, 0],
      fixed: Array<boolean>(6).fill(!i || fixed),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
    })),
  };
}

it('recovers the Green strain force and its work conjugate under uniform extension', () => {
  const s = createAncfCable(beam(1, 1, true));
  for (const j of [3, 6, 9]) s.prescribed[j] = 0.1;
  solveAncfCable(s, { steps: 4 });
  const sec = ancfCableSection(s, 0, 0.42);
  expect(sec.stretch).toBeCloseTo(1.1, 13);
  expect(sec.strain).toBeCloseTo(0.105, 13);
  expect(sec.curvature).toBeCloseTo(0, 13);
  expect(sec.axialForce).toBeCloseTo(105, 11);
  expect(s.reaction[6]).toBeCloseTo(115.5, 11);
  expect(s.reaction[0]).toBeCloseTo(-115.5, 11);
  expect(s.reaction[9]).toBeCloseTo(0, 11);
  expect(ancfCableResponse(s).strainEnergy).toBeCloseTo(500 * 0.105 ** 2, 11);
});
it('matches the small load cantilever deflection, slope, and root moment', () => {
  const s = createAncfCable(beam());
  const F = 1e-4;
  s.load[7] = F;
  solveAncfCable(s);
  expect(s.displacement[7]).toBeCloseTo(F / 30, 12);
  expect(s.displacement[10]).toBeCloseTo(F / 20, 12);
  expect(s.reaction[4]).toBeCloseTo(-F, 11);
  expect(ancfCableSection(s, 0, 0).bendingMoment).toBeCloseTo(F, 11);
});
it('differentiates the spatial energy twice and preserves force and moment balance', () => {
  const s = createAncfCable(beam()),
    u = s.displacement;
  u.set([-0.08, 0.15, -0.12, -0.15, 0.43, -0.2], 6);
  const base = ancfCableResponse(s);
  const sparse = sparseAncfCableResponse(createSparseAncfCable(beam()), u);
  const h = 1e-6;
  for (let j = 0; j < 12; j++) {
    const pos = u.slice(),
      neg = u.slice();
    pos[j]! += h;
    neg[j]! -= h;
    const p = ancfCableResponse(s, pos),
      m = ancfCableResponse(s, neg);
    expect((p.strainEnergy - m.strainEnergy) / (2 * h)).toBeCloseTo(base.internal[j]!, 6);
    for (let i = 0; i < 12; i++) {
      const derivative = (p.internal[i]! - m.internal[i]!) / (2 * h);
      expect(derivative).toBeCloseTo(base.tangent[i]![j]!, 5);
      expect(sparse.tangent.get(i, j)).toBe(base.tangent[i]![j]!);
    }
  }
  // Apply a proper cyclic axis permutation and translate each position.
  const q = u.slice(),
    x = s.rest.map((v, i) => v + u[i]!);
  for (let k = 0; k < 3; k++) {
    expect(base.internal[k]! + base.internal[k + 6]!).toBeCloseTo(0, 11);
    let torque = 0;
    for (let j = 0; j < 12; j += 3) {
      const a = j + ((k + 1) % 3),
        b = j + ((k + 2) % 3);
      torque += x[a]! * base.internal[b]! - x[b]! * base.internal[a]!;
      q[j + k] = x[a]! - s.rest[j + k]! + (j % 6 ? 0 : k + 2);
    }
    expect(torque).toBeCloseTo(0, 11);
  }
  const rotated = ancfCableResponse(s, q);
  expect(rotated.strainEnergy).toBeCloseTo(base.strainEnergy, 11);
  for (let i = 0; i < 12; i++)
    expect(rotated.internal[i]).toBeCloseTo(base.internal[i - (i % 3) + ((i + 1) % 3)]!, 10);
});
it('integrates rotational kinetic energy, line loads, nodal masses, and point work', () => {
  const p = beam(1, 2);
  const s = createAncfCable({
    nodes: [{ ...p.nodes[0]!, mass: 3 }, p.nodes[1]!],
    elements: [{ ...p.elements[0]!, lineLoad: [0, 2, 0] }],
    gravity: [0, -10, 0],
  });
  expect(s.totalMass).toBe(13);
  s.velocity[4] = s.velocity[10] = 3;
  s.velocity[7] = 6;
  expect(ancfCableResponse(s).kinetic).toBeCloseTo((0.5 * 10 * 3 ** 2 * 2 ** 2) / 3, 12);
  expect(s.load[1]! + s.load[7]!).toBeCloseTo(-126, 12);
  expect(s.load[4]! + 2 * s.load[7]! + s.load[10]!).toBeCloseTo(-96, 12);
  const a = 0.37,
    F = [1.5, -3, 8];
  s.velocity.set([0.7, 3, 1, 0.04, 2, 0.2, 1, -1, 0.8, 0.1, 0.3, 0.4]);
  const force = ancfCablePointLoad(s, 0, a, F);
  const section = ancfCableSection(s, 0, a);
  const power = force.reduce((sum, v, i) => sum + v * s.velocity[i]!, 0);
  expect(power).toBeCloseTo(
    F.reduce((sum, v, i) => sum + v * section.velocity[i]!, 0),
    12
  );
});
it('includes signed slope reactions during prescribed acceleration', () => {
  const s = createAncfCable(beam(1, 2, true));
  s.prescribed[1] = s.prescribed[7] = 0.01;
  stepAncfCable(s, 0.1);
  expect(s.reaction[1]).toBeCloseTo(5, 12);
  expect(s.reaction[7]).toBeCloseTo(5, 12);
  expect(s.reaction[4]).toBeCloseTo(10 / 6, 12);
  expect(s.reaction[10]).toBeCloseTo(-10 / 6, 12);
});
function capture(s: AncfCable | SparseAncfCable) {
  return structuredClone([
    s.time,
    s.previousLoad,
    s.load,
    s.prescribed,
    s.displacement,
    s.velocity,
    s.reaction,
  ]);
}
for (const type of ['ancf-cable', 'sparse-ancf-cable'] as const) {
  it('integrates free fall from the ' + type + ' scenario with atomic adaptive steps', () => {
    const p = beam(2);
    p.nodes[0]!.fixed.fill(false);
    const options = { ...p, gravity: [0, -10, 0] };
    const format = type === 'ancf-cable' ? 'json' : 'yaml';
    const scenario = serializeContinuum({ version: 1, type, options }, format);
    const s = loadContinuum(scenario, format);
    expect(s.type).toBe(type);
    if (s.type !== 'ancf-cable' && s.type !== 'sparse-ancf-cable') throw Error(s.type);
    expect(stepAdaptive(s, 0.02).method).toBe('sdirk2');
    for (const i of [0, 6, 12]) {
      expect(s.displacement[i + 1]).toBeCloseTo(-0.002, 11);
      expect(s.velocity[i + 1]).toBeCloseTo(-0.2, 10);
      expect(s.velocity[i + 4]).toBeCloseTo(0, 10);
    }
    const before = capture(s);
    expect(() => stepAdaptive(s, 0.01, { initialStep: 0.005, maxAttempts: 1 })).toThrow(
      AdaptiveStepError
    );
    expect(capture(s)).toEqual(before);
  });
}
it('rolls back failed sparse steps and rejects an interior cusp between Gauss points', () => {
  const s = createSparseAncfCable(beam(2));
  s.load[13] = -8;
  solveSparseAncfCable(s, { steps: 4 });
  s.load[13] = 0;
  const snapshot = capture(s);
  expect(() => solveSparseAncfCable(s, { linear: { maxIterations: 1 } })).toThrow();
  expect(capture(s)).toEqual(snapshot);
  const m = createAncfCable(beam(1, 1, true));
  m.prescribed[9] = -2;
  const before = capture(m);
  expect(() => solveAncfCable(m)).toThrow(/tangent/);
  expect(capture(m)).toEqual(before);
});
it('validates geometry, restraints, and sample coordinates', () => {
  const p = beam(),
    node = p.nodes[1]!,
    e = p.elements[0]!;
  for (const bad of [{ slope: [0, 0, 0] }, { fixed: [true] }, { prescribed: [0, 1, 0, 0, 0, 0] }])
    expect(() => createAncfCable({ ...p, nodes: [p.nodes[0]!, { ...node, ...bad }] })).toThrow();
  for (const bad of [
    { nodes: [1, 1] },
    { length: 0 },
    { area: 0 },
    { density: NaN },
    { lineLoad: [0, 1] },
  ])
    expect(() => createAncfCable({ ...p, elements: [{ ...e, ...bad }] })).toThrow();
  expect(() =>
    createAncfCable({ ...p, nodes: [...p.nodes, { ...node, fixed: clamped }] })
  ).toThrow();
  const s = createAncfCable(p);
  expect(() => ancfCableSection(s, 0, -0.01)).toThrow();
  expect(() => ancfCablePointLoad(s, 1, 0.5, [0, 0, 0])).toThrow();
});
it('stores a long cable in sparse inertia and tangent matrices', () => {
  const p = beam(300, 300);
  expect(() => createAncfCable(p)).toThrow();
  const s = createSparseAncfCable(p);
  expect(s.massMatrix.nnz).toBeLessThan(8 * s.rest.length);
  expect(sparseAncfCableResponse(s).tangent.nnz).toBeLessThan(19 * s.rest.length);
});

it('conserves free momentum when a prescribed support abruptly starts and stops', () => {
  const p = beam();
  p.nodes[1]!.fixed = [true, false, true, true, true, true];
  for (const s of [createAncfCable(p), createSparseAncfCable(p)]) {
    // Over 1 microsecond elastic impulse is below 2e-10 N s. With one
    // free y coordinate, momentum there is (54 vA + 156 vB) m / 420.
    s.prescribed[1] = 1e-6;
    const freeMomentum = () => s.massMatrix.matvec(Array.from(s.velocity))[7]!;
    stepAdaptive(s, 1e-6);
    expect(s.velocity[1]).toBeCloseTo(1, 11);
    expect(s.velocity[7]).toBeCloseTo(-54 / 156, 9);
    expect(Math.abs(freeMomentum())).toBeLessThan(2e-10);
    stepAdaptive(s, 1e-6);
    expect(s.velocity[1]).toBeCloseTo(0, 11);
    expect(s.velocity[7]).toBeCloseTo(0, 9);
    expect(Math.abs(freeMomentum())).toBeLessThan(5e-10);
  }
});
