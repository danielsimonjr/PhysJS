import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSparseStructure,
  createStructure,
  hexaPoint,
  hexaVolume,
  hexaFaceForces,
  hexaStressAt,
  structureEnergy,
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  stepSparseSolid,
  createPlastic,
  plasticResponse,
  createSparseFinitePlastic,
  sparseFinitePlasticResponse,
  solveStatic,
  solveSparseStatic,
  loadContinuum,
  serializeContinuum,
  type HexaElement,
  type StructureNode,
  type StructureOptions,
} from '../src/index';

const parametric = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
  [0, -1, -1],
  [1, 0, -1],
  [0, 1, -1],
  [-1, 0, -1],
  [0, -1, 1],
  [1, 0, 1],
  [0, 1, 1],
  [-1, 0, 1],
  [-1, -1, 0],
  [1, -1, 0],
  [1, 1, 0],
  [-1, 1, 0],
] as const;
function vertices(map: (r: number, s: number, t: number) => number[]): StructureNode[] {
  return parametric.map(([r, s, t]) => ({ position: map(r, s, t) }));
}
const nodes = vertices((r, s, t) => [r, s, t]);
const hexa = {
  type: 'hexa',
  nodes: nodes.map((_, i) => i),
  order: 2,
  density: 3,
  young: 1200,
  poisson: 0.25,
} as const;
const mesh = { nodes, elements: [hexa] };

it('interpolates all 20 physical nodes and the full quadratic displacement gradient', () => {
  const s = createStructure(mesh);
  for (const [i, p] of parametric.entries()) {
    const point = hexaPoint(s, 0, p);
    for (const [j, w] of point.weights.entries()) expect(w).toBeCloseTo(i === j ? 1 : 0, 13);
    const [x, y, z] = p;
    s.displacement.set([x * x + y * z, x * y + z * z, y * y - x * z], 3 * i);
  }
  const x = 0.27,
    y = -0.4,
    z = 0.62;
  const p = hexaPoint(s, 0, [x, y, z]);
  expect(p.weights.reduce((r, v) => r + v, 0)).toBeCloseTo(1, 12);
  expect(p.displacement[0]).toBeCloseTo(x * x + y * z, 12);
  expect(p.displacement[1]).toBeCloseTo(x * y + z * z, 12);
  expect(p.displacement[2]).toBeCloseTo(y * y - x * z, 12);
  const { strain } = hexaStressAt(s, 0, [x, y, z]);
  expect(strain[0]![0]).toBeCloseTo(2 * x, 12);
  expect(strain[1]![1]).toBeCloseTo(x, 12);
  expect(strain[2]![2]).toBeCloseTo(-x, 12);
  expect(strain[1]![2]).toBeCloseTo(y + z, 12);
});

it('identifies a zero-energy displacement mode of the reduced stiffness rule', () => {
  // The two nonzero strains are proportional to s²-1/3 and r²-1/3. Both
  // vanish at the eight reduced stations. Full integration gives 1024 A².
  const A = 0.01;
  const displacement = parametric.flatMap(([r, s]) => [
    A * r * (s * s - 1 / 3),
    -A * s * (r * r - 1 / 3),
    0,
  ]);
  for (const integration of ['full', 'reduced'] as const) {
    const s = createStructure({ nodes, elements: [{ ...hexa, integration }] });
    s.displacement.set(displacement);
    expect(structureEnergy(s).elastic).toBeCloseTo(integration === 'full' ? 1024 * A * A : 0, 11);
  }
});

it('integrates the physical volume, second-order velocity field and inertia on a curved map', () => {
  // det J=(1+a(1-r²))(1+b(1-r²)), hence det J times v² is degree eight.
  const a = 0.32,
    b = -0.13;
  const curved = vertices((r, s, t) => [r, s * (1 + a * (1 - r * r)), t * (1 + b * (1 - r * r))]);
  const volume = 8 * (1 + ((a + b) * 2) / 3 + (8 * a * b) / 15);
  const reduced = 8 * (1 + (2 * a) / 3) * (1 + (2 * b) / 3);
  const kinetic = 12 * (1 / 5 + (1 / 5 - 1 / 7) * (a + b) + (1 / 5 - 2 / 7 + 1 / 9) * a * b);
  const options = { nodes: curved, elements: [{ ...hexa, integration: 'reduced' as const }] };
  for (const create of [createStructure, createSparseStructure]) {
    const s = create({ ...options, massModel: 'consistent', gravity: [0, 0, -2] });
    expect(s.elements[0]!.volume).toBeCloseTo(volume, 11);
    expect(hexaVolume(s, 0)).toBeCloseTo(volume, 11);
    for (const [i, [r]] of parametric.entries()) s.velocity[3 * i] = r * r;
    expect(structureEnergy(s).kinetic).toBeCloseTo(kinetic, 11);
    expect(s.load.reduce((q, v) => q + v, 0)).toBeCloseTo(-volume * 6, 10);
  }
  const native = createStructure({ ...options, quadraticConvention: 'chrono-10' });
  expect(native.mass[0]).toBeCloseTo((3 * reduced) / 20, 12);
  expect(native.elements[0]!.volume).toBeCloseTo(volume, 11);
  expect(createStructure(options).mass[0]).toBeCloseTo((3 * volume) / 20, 12);
});

it('rejects a narrow inverted region missed by corners and both Gauss rules and accepts positive maps after subdivision', () => {
  // det J=(r-0.4)^2 + d. All corners and all 8 or 27 quadrature points
  // see det J > 0 even with d=-.02.
  const section = (d: number) => vertices((r, s, t) => [r, s * ((r - 0.4) ** 2 + d), t]);
  const s = createSparseSolid(mesh);
  const folded = section(-0.02);
  expect(() => createSparseStructure({ nodes: folded, elements: [hexa] })).toThrow('Inverted');
  const displacement = Float64Array.from(
    folded.flatMap((n, i) => n.position.map((x, k) => x - parametric[i]![k]!))
  );
  expect(() => hexaVolume(s, 0, displacement)).toThrow('Inverted');
  expect(() => sparseSolidResponse(s, displacement)).toThrow('Inverted');
  expect(hexaVolume(createStructure({ nodes: section(0.02), elements: [hexa] }), 0)).toBeCloseTo(
    8 * (1 / 3 + 0.16 + 0.02),
    11
  );
});

it('distributes constant pressure to eight face nodes including the negative corner shares', () => {
  const s = createStructure(mesh);
  const f = hexaFaceForces(s, 0, 5, 3);
  for (const [i, [, , z]] of parametric.entries()) {
    expect(f[3 * i + 2]).toBeCloseTo(z === 1 ? (i < 8 ? 1 : -4) : 0, 12);
    expect(f[3 * i]).toBeCloseTo(0, 12);
    expect(f[3 * i + 1]).toBeCloseTo(0, 12);
  }
  expect(f.reduce((r, v) => r + v, 0)).toBeCloseTo(-12, 12);
});

it('solves the exact pure-bending displacement and stress in a single cantilever element via JSON and YAML', () => {
  const input = JSON.parse(
    readFileSync(new URL('../../examples/hexa20-bending.json', import.meta.url), 'utf8')
  ) as { version: 1; type: 'sparse-structure'; options: StructureOptions };
  for (const type of ['structure', 'sparse-structure'] as const) {
    const s =
      type === 'structure'
        ? loadContinuum(serializeContinuum({ ...input, type }, 'yaml'), 'yaml')
        : loadContinuum(JSON.stringify(input));
    if (s.type !== 'structure' && s.type !== 'sparse-structure') throw Error();
    const k = 0.01,
      E = 1.2e6;
    s.load.set(hexaFaceForces(s, 0, 1, (p) => [-E * k * p[2]!, 0, 0]));
    if (s.type === 'structure') solveStatic(s);
    else solveSparseStatic(s, { relativeTolerance: 1e-10 });
    for (let i = 0; i < 20; i++) {
      const x = s.rest[i * 3]!,
        z = s.rest[i * 3 + 2]!;
      expect(s.displacement[i * 3]).toBeCloseTo(-k * x * z, 10);
      expect(s.displacement[i * 3 + 2]).toBeCloseTo(0.5 * k * x * x, 10);
    }
    expect(hexaStressAt(s, 0, [0.23, -0.2, 0.7]).stress[0]![0]).toBeCloseTo(-840, 6);
    expect(structureEnergy(s).elastic).toBeCloseTo(0.016, 9);
  }
});

it('differentiates the nonlinear material response and leaves the last step intact on a failed solve', () => {
  const s = createSparseSolid({
    nodes: nodes.map((p) => ({ ...p, fixed: Array(3).fill(p.position[0] === -1) })),
    elements: [hexa],
  });
  const u = s.rest.map((x, i) => 0.02 * x + 0.007 * Math.sin(0.47 * i)),
    v = u.map((_, i) => Math.cos(i * 0.31));
  const h = 1e-6;
  const predict = sparseSolidResponse(s, u).tangent.matvec(Array.from(v));
  const evalForce = (a: number) =>
    sparseSolidResponse(
      s,
      u.map((x, i) => x + a * v[i]!)
    ).internal;
  const a = evalForce(h),
    b = evalForce(-h);
  for (const [i, f] of predict.entries()) expect(f).toBeCloseTo((a[i]! - b[i]!) / (2 * h), 4);
  s.load[3] = 100;
  expect(() =>
    stepSparseSolid(s, 0.01, {
      maxIterations: 1,
      absoluteTolerance: 1e-14,
      relativeTolerance: 1e-14,
    })
  ).toThrow();
  expect(s.time).toBe(0);
  expect(s.displacement.every((x) => x === 0)).toBe(true);
  expect(s.velocity.every((x) => x === 0)).toBe(true);
});

it('retains all midsides under rigid motion and allocates distinct integration histories for both plasticity laws', () => {
  const s = createSolid({ ...mesh, material: 'corotational' });
  const rigid = Float64Array.from(parametric.flatMap(([x, y]) => [2 - y - x, x - y + 0.7, 1]));
  const result = solidResponse(s, rigid);
  expect(Math.max(...result.internal.map(Math.abs))).toBeLessThan(1e-9);
  const options = { nodes, elements: [{ ...hexa, yieldStress: 1, hardening: 50 }] };
  const small = createPlastic(options),
    finite = createSparseFinitePlastic(options);
  const stretch = s.rest.map((x, i) => (i % 3 === 0 ? 0.02 * x : 0));
  const translated = stretch.map((u, i) => u + 0.5 + (i % 3));
  const a = plasticResponse(small, translated),
    b = sparseFinitePlasticResponse(finite, stretch);
  for (const response of [a, b]) {
    const e = response.elements[0]!;
    if (e.type !== 'hexa') throw Error();
    expect(e.points).toHaveLength(27);
    expect(e.equivalentPlasticStrain).toBeGreaterThan(0);
    for (const p of e.points!)
      expect(p.equivalentPlasticStrain).toBeCloseTo(e.equivalentPlasticStrain, 11);
  }
  expect(small.history[0]!.equivalentPlasticStrain).toBe(0);
  expect(finite.history[0]!.equivalentPlasticStrain).toBe(0);
});

it('requires compatible midsides and excludes incompatible curvature, EAS and integration options', () => {
  const invalid: HexaElement[] = [
    { ...hexa, curvature: true },
    { ...hexa, enhancedStrain: 'eas9' },
    { ...hexa, order: 1, nodes: hexa.nodes.slice(0, 8), integration: 'reduced' },
  ];
  for (const element of invalid)
    expect(() => createStructure({ nodes, elements: [element] })).toThrow();
  // Adjacent linear cell shares an edge, with four new vertices on the +r side.
  const next = [
    ...nodes,
    ...[1, 2, 5, 6].map((i) => ({ position: [3, ...nodes[i]!.position.slice(1)] })),
  ];
  expect(() =>
    createStructure({
      nodes: next,
      elements: [hexa, { ...hexa, order: 1, nodes: [1, 20, 21, 2, 5, 22, 23, 6] }],
    })
  ).toThrow('midside');
});
