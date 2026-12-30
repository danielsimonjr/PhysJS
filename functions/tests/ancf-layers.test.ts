import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamPoint,
  ancfBeamLayerPoint,
  ancfBeamSection,
  ancfBeamResponse,
  ancfBeamModes,
  sparseAncfBeamModes,
  stepAncfBeam,
  stepSparseAncfBeam,
  solveSparseAncfBeam,
  loadContinuum,
  serializeContinuum,
  stepAdaptive,
  type AncfBeamOptions,
  type AncfBeamLayer,
} from '../src/index';

const layers = [
  { thickness: 0.04, density: 430, young: 1.5e6, poisson: 0, alphaDamp: 0.007 },
  { thickness: 0.04, density: 1200, young: 4.2e6, poisson: 0, alphaDamp: 0 },
];
const width = 0.1;
function setup(
  plies: readonly AncfBeamLayer[] = layers,
  integration: 'selective' | 'full' = 'selective'
): AncfBeamOptions {
  return {
    nodes: [0, 1].map((x) => ({
      position: [x, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(x === 0),
    })),
    elements: [{ nodes: [0, 1], width, layers: plies, integration }],
  };
}
const h = 0.04;
const moment = (k: number, j: number) =>
  (width * ((j * h) ** (k + 1) - ((j - 1) * h) ** (k + 1))) / (k + 1);
const weighted = (k: number, key: 'young' | 'density') =>
  layers.reduce((sum, l, j) => sum + moment(k, j) * l[key], 0);
it('resolves both faces of an interface, strain continuity, stress jumps and the offset axial resultant', () => {
  const s = createAncfBeam(setup());
  const stretch = 1.08,
    eps = (stretch ** 2 - 1) / 2;
  s.displacement[3] = s.displacement[12] = s.displacement[15] = stretch - 1;
  // Stretch the transverse directors too. The Cauchy stress and the
  // current cut area change together and the current Z lever arm grows.
  s.displacement[7] = s.displacement[19] = -0.12;
  s.displacement[11] = s.displacement[23] = 0.16;
  const lower = ancfBeamLayerPoint(s, 0, 0, 0.52, 0.31, 1);
  const upper = ancfBeamLayerPoint(s, 0, 1, 0.52, 0.31, -1);
  expect(lower.position).toEqual(upper.position);
  expect(lower.z).toBe(0);
  expect(upper.strain).toEqual(lower.strain);
  expect(lower.stress[0]![0]).toBeCloseTo(layers[0]!.young * eps, 8);
  expect(upper.stress[0]![0]).toBeCloseTo(layers[1]!.young * eps, 8);
  expect(ancfBeamPoint(s, 0, 0.52, 0.31, 0).layer).toBe(1);
  expect(ancfBeamPoint(s, 0, 0.52, 0.31, -1).layer).toBe(0);
  const section = ancfBeamSection(s, 0, 0.23);
  expect(section.force[0]).toBeCloseTo(stretch * eps * weighted(0, 'young'), 9);
  expect(section.moment[1]).toBeCloseTo(stretch * eps * 1.16 * weighted(1, 'young'), 9);
  expect(section.moment[2]).toBeCloseTo(0, 10);
  for (const [j, l] of layers.entries()) {
    expect(section.layers[j]!.force[0]).toBeCloseTo(stretch * eps * moment(0, j) * l.young, 9);
    expect(section.layers[j]!.moment[1]).toBeCloseTo(
      stretch * eps * 1.16 * moment(1, j) * l.young,
      9
    );
  }
  // A superposed rigid rotation around z carries both resultants.
  for (let j = 0; j < s.rest.length; j += 3) {
    const x = s.rest[j]! + s.displacement[j]!,
      y = s.rest[j + 1]! + s.displacement[j + 1]!;
    s.displacement[j] = -y - s.rest[j]!;
    s.displacement[j + 1] = x - s.rest[j + 1]!;
  }
  const rotated = ancfBeamSection(s, 0, 0.23);
  expect(rotated.force[1]).toBeCloseTo(section.force[0]!, 8);
  expect(rotated.moment[0]).toBeCloseTo(-section.moment[1]!, 8);
});
it('integrates finite bending and membrane coupling on the root section of an unsymmetric stack', () => {
  const s = createSparseAncfBeam(setup());
  const a = 0.033,
    k = 1.16;
  // u_x = a X - k X Z, u_z = k X²/2. At X=0 the only stretch is
  // 1+a-kZ and Pxx/E = d + 3d²/2 + d³/2 with d = a-kZ.
  s.displacement[3] = s.displacement[12] = s.displacement[15] = a;
  s.displacement[14] = k / 2;
  s.displacement[17] = k;
  s.displacement[21] = -k;
  const coefficients = [
    a + 1.5 * a * a + 0.5 * a ** 3,
    -k * (1 + 3 * a + 1.5 * a * a),
    1.5 * k * k * (1 + a),
    -0.5 * k ** 3,
  ];
  const exact = (offset: number) =>
    coefficients.reduce((sum, value, i) => sum + value * weighted(i + offset, 'young'), 0);
  const r = ancfBeamSection(s, 0, 0);
  expect(r.force[0]).toBeCloseTo(exact(0), 9);
  expect(r.moment[1]).toBeCloseTo(exact(1), 10);
  expect(r.force[2]).toBeCloseTo(0, 12);
});
it('retains eccentric inertia, gravity moments and damping outside a lossless middle plane', () => {
  const gravity = -9.81;
  const s = createAncfBeam({ ...setup(), gravity: [gravity, 0, 0] });
  const speed = -0.47,
    omega = 3.2;
  s.velocity[0] = s.velocity[12] = speed;
  s.velocity[9] = s.velocity[21] = omega;
  const m0 = weighted(0, 'density'),
    m1 = weighted(1, 'density'),
    m2 = weighted(2, 'density');
  expect(s.totalMass).toBeCloseTo(m0, 12);
  expect(s.load[0]! + s.load[12]!).toBeCloseTo(m0 * gravity, 11);
  expect(s.load[9]! + s.load[21]!).toBeCloseTo(m1 * gravity, 11);
  expect(ancfBeamResponse(s).kinetic).toBeCloseTo(
    0.5 * (m0 * speed ** 2 + 2 * m1 * speed * omega + m2 * omega ** 2),
    11
  );
  const rate = 0.23;
  s.velocity.fill(0);
  s.velocity[3] = s.velocity[12] = s.velocity[15] = rate;
  const r = ancfBeamResponse(s);
  const b = layers[0]!.young * layers[0]!.alphaDamp * width * h;
  expect(r.materialPower).toBeCloseTo(b * rate ** 2, 11);
  expect(ancfBeamSection(s, 0, 0.48).force[0]).toBeCloseTo(b * rate, 10);
  expect(ancfBeamSection(s, 0, 0.48).layers[1]!.force[0]).toBeCloseTo(0, 12);
});
it('uses the same consistent mass for inertial and gravitational loads in free fall', () => {
  const input = setup();
  const s = createSparseAncfBeam({
    ...input,
    gravity: [0, -9.81, 0],
    nodes: input.nodes.map((p) => ({ ...p, fixed: Array<boolean>(12).fill(false) })),
  });
  stepSparseAncfBeam(s, 0.003);
  for (const [j, v] of s.velocity.entries())
    expect(v).toBeCloseTo(j % 12 === 1 ? -9.81 * 0.003 : 0, 10);
  expect(Math.max(...s.reaction.map(Math.abs))).toBeLessThan(1e-10);
});
it('recovers the bending and shear frequency for a single free tip Z-director x component', () => {
  const input = setup(layers, 'full');
  const o = {
    ...input,
    nodes: input.nodes.map((p, i) => ({
      ...p,
      fixed: Array.from({ length: 12 }, (_, j) => i === 0 || j !== 9),
    })),
  };
  // u_x = q X Z. The section stiffness contains both axial bending
  // and transverse shear, while the mass uses the density second moment.
  const K = weighted(2, 'young') + weighted(0, 'young') / 6;
  const M = weighted(2, 'density') / 3;
  const frequency = Math.sqrt(K / M) / (2 * Math.PI);
  expect(ancfBeamModes(createAncfBeam(o))[0]!.frequency).toBeCloseTo(frequency, 9);
  expect(sparseAncfBeamModes(createSparseAncfBeam(o), 1).modes[0]!.frequency).toBeCloseTo(
    frequency,
    9
  );
});
it('preserves homogeneous full integration when a material is subdivided into artificial layers', () => {
  const props = { density: 610, young: 1.7e6, poisson: 0.29, alphaDamp: 0.004 };
  const o = setup(
    [0.012, 0.042, 0.026].map((thickness) => ({ ...props, thickness })),
    'full'
  );
  const a = createAncfBeam(o),
    b = createAncfBeam({
      ...o,
      elements: [{ ...props, nodes: [0, 1], width, height: 0.08, integration: 'full' }],
    });
  const u = a.rest.map((_, i) => Math.sin(i) * 0.037),
    v = a.rest.map((_, i) => Math.cos(i) * 0.41);
  const p = ancfBeamResponse(a, u, v),
    q = ancfBeamResponse(b, u, v);
  expect(p.strainEnergy).toBeCloseTo(q.strainEnergy, 11);
  expect(p.materialPower).toBeCloseTo(q.materialPower, 10);
  expect(p.kinetic).toBeCloseTo(q.kinetic, 11);
  for (const [i, x] of p.internal.entries()) {
    expect(x).toBeCloseTo(q.internal[i]!, 9);
    for (let j = 0; j < 24; j++) expect(p.tangent[i]![j]).toBeCloseTo(q.tangent[i]![j]!, 8);
  }
});
it('round trips layered descriptions, solves both systems and restores failed increments', () => {
  const o = setup();
  const dense = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-beam', options: o }, 'json'),
    'json'
  );
  const sparse = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-ancf-beam', options: o }, 'yaml'),
    'yaml'
  );
  if (dense.type !== 'ancf-beam' || sparse.type !== 'sparse-ancf-beam')
    throw Error('beam scenario');
  for (const s of [dense, sparse]) {
    expect(s.elements[0]!.layers.map((l) => l.thickness)).toEqual([0.04, 0.04]);
    s.load[12] = 9;
  }
  stepAncfBeam(dense, 0.002, { steps: 2 });
  stepSparseAncfBeam(sparse, 0.002, { steps: 2 });
  for (const [i, x] of dense.displacement.entries())
    expect(x).toBeCloseTo(sparse.displacement[i]!, 12);
  const snapshot = () =>
    structuredClone([
      sparse.time,
      sparse.displacement,
      sparse.velocity,
      sparse.reaction,
      sparse.previousLoad,
    ]);
  const saved = snapshot();
  sparse.load[14] = 5;
  expect(() => solveSparseAncfBeam(sparse, { maxIterations: 1 })).toThrow();
  expect(snapshot()).toEqual(saved);
  expect(() => stepAdaptive(sparse, 0.001, { initialStep: 0.0005, maxAttempts: 1 })).toThrow();
  expect(snapshot()).toEqual(saved);
}, 30000);
it('rejects ambiguous sections, invalid layers, unresolved thickness and invalid queries', () => {
  const o = setup(),
    e = o.elements[0]!;
  for (const bad of [
    { layers: [] },
    { height: 0.08 },
    { density: 500 },
    { alphaDamp: 0 },
    { young: 1 },
    { layers: null },
    ...[
      { thickness: -1 },
      { thickness: 1e-18 },
      { thickness: Infinity },
      { density: 0 },
      { alphaDamp: -1 },
      { materialRotation: [0.2, 0, 0, 0] },
      { width: 0.1 },
      { integration: 'full' },
    ].map((x) => ({ layers: [layers[0], { ...layers[1], ...x }] })),
  ])
    expect(() =>
      createAncfBeam({ ...o, elements: [{ ...e, ...bad }] } as AncfBeamOptions)
    ).toThrow();
  const s = createAncfBeam(o);
  for (const l of [2, -1, 0.2, NaN]) expect(() => ancfBeamLayerPoint(s, 0, l, 0.42)).toThrow();
  expect(() => ancfBeamLayerPoint(s, 0, 0, 0.3, 0.2, -1.01)).toThrow();
  expect(() => ancfBeamSection(s, 0, 1.2)).toThrow();
  expect(() => ancfBeamSection(s, 1, 0.2)).toThrow();
});
