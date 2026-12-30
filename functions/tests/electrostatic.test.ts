import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { electricConstant } from '@danielsimonjr/mathts-functions';
import {
  createElectrostatic,
  createSparseElectrostatic,
  solveElectrostatic,
  solveSparseElectrostatic,
  electrodeCapacitance,
  electrostaticForces,
  electrostaticResponse,
  appliedElectrostaticCharge,
  loadContinuum,
  serializeContinuum,
  SparseSolveError,
  type ElectrostaticOptions,
} from '../src/index';

const points = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const nodes = points.map((position) => ({ position }));
const elements = [{ nodes: [0, 1, 2, 3], relativePermittivity: 6 }];
const electrodes = [{ nodes: [0], potential: 0 }];
const base = { nodes, elements, electrodes };

it('recovers a charged foil potential and differential capacitance without disturbing the solution', () => {
  const s = loadContinuum(
    readFileSync(new URL('../../examples/electrostatic.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  if (s.type !== 'sparse-electrostatic') throw Error('Expected an electrostatic field');
  const eps = s.vacuumPermittivity;
  expect(eps).toBe(electricConstant.toNumeric('F/m') as number);
  const left = (eps * 2 * 0.08 * 0.03) / 0.0008,
    right = (eps * 6 * 0.08 * 0.03) / 0.0012;
  const series = (left * right) / (left + right);
  for (const charge of [0, 1e-9, -3.5e-9]) {
    s.floatingCharge[1] = charge;
    const r = solveSparseElectrostatic(s);
    const v = (charge + 120 * right) / (left + right);
    for (const id of [4, 5, 6, 7]) expect(s.potential[id]).toBeCloseTo(v, 10);
    expect(r.electrodes[1]!.charge).toBeCloseTo(charge, 20);
    expect(r.balance).toBeCloseTo(0, 20);
    expect(r.energy).toBeCloseTo(0.5 * (left * v ** 2 + right * (120 - v) ** 2), 17);
    const state = [
      ...s.potential,
      ...s.relativePotential,
      ...s.reaction,
      ...s.drivenPotential,
      ...s.floatingCharge,
    ];
    const C = electrodeCapacitance(s);
    expect(C.electrodes).toEqual([0, 2]);
    for (const i of [0, 1])
      for (const j of [0, 1]) expect(C.matrix[i]![j]).toBeCloseTo(i === j ? series : -series, 22);
    expect([
      ...s.potential,
      ...s.relativePotential,
      ...s.reaction,
      ...s.drivenPotential,
      ...s.floatingCharge,
    ]).toEqual(state);
    const f = electrostaticForces(s);
    const normal = [8, 9, 10, 11].reduce((sum, i) => sum + f[i * 3]!, 0);
    expect(normal).toBeCloseTo((-0.5 * right * (120 - v) ** 2) / 0.0012, 14);
  }
});

it('imposes Gauss law on a charged face and preserves fields and energy under large gauge shifts', () => {
  const domain = {
    ...base,
    elements: [{ nodes: [0, 1, 2, 3], permittivity: 2e-11 }],
    surfaces: [{ nodes: [0, 2, 3], chargeDensity: 6e-12 }],
    electrodes: [{ nodes: [1], potential: 0 }],
  };
  for (const create of [createElectrostatic, createSparseElectrostatic]) {
    const s = create(domain);
    const solve = () =>
      s.type === 'electrostatic' ? solveElectrostatic(s) : solveSparseElectrostatic(s);
    const report = solve();
    expect(report.appliedCharge).toBeCloseTo(3e-12, 24);
    expect(report.electrodes[0]!.charge).toBeCloseTo(-3e-12, 24);
    const q = appliedElectrostaticCharge(s);
    for (const i of [0, 2, 3]) expect(q[i]).toBeCloseTo(1e-12, 24);
    const original = electrostaticResponse(s, 0);
    s.drivenPotential[0] = 1e5;
    const second = solve();
    expect(second.energy).toBeCloseTo(report.energy, 20);
    for (const [j, v] of electrostaticResponse(s, 0).field.entries())
      expect(v).toBeCloseTo(original.field[j]!, 9);
    s.surfaceChargeDensity[0] = 0;
    s.volumeChargeDensity[0] = 24e-12;
    s.nodeCharge[1] = -2e-12;
    expect(solve().appliedCharge).toBeCloseTo(2e-12, 24);
  }
});

it('uses physical coulombs for sparse tolerances and resolves femtocoulomb excitations', () => {
  const s = createSparseElectrostatic(base);
  s.nodeCharge[1] = 3e-16;
  const report = solveSparseElectrostatic(s, { absoluteTolerance: 1e-22 });
  expect(report.linear?.iterations).toBeGreaterThan(0);
  expect(report.linear?.rhsNorm).toBeCloseTo(3e-16, 27);
  expect(report.linear?.tolerance).toBeCloseTo(1e-22, 29);
  expect(s.potential[1]).toBeCloseTo(3e-16 / s.vacuumPermittivity, 14);
  expect(s.reaction[0]).toBeCloseTo(-3e-16, 27);
  s.nodeCharge[1] = 0;
  expect(solveSparseElectrostatic(s).energy).toBe(0);
});

it('transfers potential across otherwise disconnected dielectric regions by a floating link', () => {
  const input = {
    nodes: [...nodes, ...points.map((p) => ({ position: [p[0]! + 2, p[1]!, p[2]!] }))],
    elements: [...elements, { nodes: [4, 5, 6, 7], relativePermittivity: 3 }],
    electrodes,
  };
  expect(() => createSparseElectrostatic(input)).toThrow('connected component');
  const s = createSparseElectrostatic({
    ...input,
    electrodes: [...electrodes, { nodes: [1, 4], charge: 1e-12 }],
  });
  const report = solveSparseElectrostatic(s);
  expect(report.electrodes[0]!.charge).toBeCloseTo(-1e-12, 22);
  for (const i of [1, 4, 5, 6, 7])
    expect(s.potential[i]).toBeCloseTo(1e-12 / s.vacuumPermittivity, 11);
  expect(electrostaticResponse(s, 1).energy).toBeCloseTo(0, 24);
});

it('matches the virtual work of changing the mesh at fixed potential or fixed conductor charge', () => {
  // Single tetra, one anisotropic material. A charged conductor has no voltage source work.
  for (const charged of [false, true]) {
    const sample = (step: number) => {
      const mesh = createElectrostatic({
        nodes: points.map((position, i) => ({
          position: position.map((v, j) => (i === 1 && j === 0 ? v + step : v)),
        })),
        electrodes: [
          { nodes: [0, 2, 3], potential: 0 },
          charged ? { nodes: [1], charge: 2e-11 } : { nodes: [1], potential: 12 },
        ],
        elements: [
          {
            nodes: [0, 1, 2, 3],
            relativePermittivity: [
              [2, 0.1, 0.2],
              [0.1, 3, -0.4],
              [0.2, -0.4, 5],
            ],
          },
        ],
      });
      return { report: solveElectrostatic(mesh), force: electrostaticForces(mesh) };
    };
    const h = 1e-5;
    const derivative = (sample(h).report.energy - sample(-h).report.energy) / (2 * h);
    const { force } = sample(0);
    expect(force[3]! / derivative).toBeCloseTo(charged ? -1 : 1, 8);
    for (const j of [0, 1, 2])
      expect([0, 1, 2, 3].reduce((sum, i) => sum + force[3 * i + j]!, 0)).toBeCloseTo(0, 22);
  }
});

it('validates mesh, sources, electrodes and tensor and rolls failed solves back', () => {
  const invalid = [
    { ...base, electrodes: [{ nodes: [1], charge: 0 }] },
    { ...base, electrodes: [{ nodes: [], potential: 0 }] },
    { ...base, electrodes: [{ nodes: [2], potential: 1, charge: 0 }] },
    { ...base, electrodes: [...electrodes, { nodes: [0, 1], charge: 0 }] },
    { ...base, elements: [{ ...elements[0], permittivity: 3 }] },
    {
      ...base,
      elements: [
        {
          nodes: [0, 1, 2, 3],
          relativePermittivity: [
            [1, 2, 0],
            [2, 1, 0],
            [0, 0, 1],
          ],
        },
      ],
    },
    { ...base, vacuumPermittivity: 0 },
    { ...base, surfaces: [{ nodes: [0, 2, 3], chargeDensity: Infinity }] },
    {
      ...base,
      surfaces: [
        { nodes: [0, 2, 3], chargeDensity: 0 },
        { nodes: [3, 0, 2], chargeDensity: 0 },
      ],
    },
  ];
  for (const item of invalid)
    expect(() => createElectrostatic(item as ElectrostaticOptions)).toThrow();
  const s = createSparseElectrostatic({
    ...base,
    electrodes: [
      { nodes: [1], potential: 2 },
      { nodes: [2], potential: 0 },
    ],
  });
  solveSparseElectrostatic(s);
  const before = [...s.potential, ...s.relativePotential, ...s.reaction];
  s.nodeCharge[3] = 2e-12;
  expect(() => solveSparseElectrostatic(s, { maxIterations: 1 })).toThrow(SparseSolveError);
  expect(() => electrodeCapacitance(s, { maxIterations: 1 })).toThrow(SparseSolveError);
  s.floatingCharge[0] = 1;
  expect(() => solveSparseElectrostatic(s)).toThrow('drive');
  s.floatingCharge[0] = 0;
  s.nodeCharge[1] = NaN;
  expect(() => solveSparseElectrostatic(s)).toThrow();
  expect([...s.potential, ...s.relativePotential, ...s.reaction]).toEqual(before);
});

it('round-trips JSON and YAML with a specified permittivity datum', () => {
  for (const type of ['electrostatic', 'sparse-electrostatic'] as const)
    for (const format of ['json', 'yaml'] as const) {
      const options = { ...base, vacuumPermittivity: 8.854187817e-12 };
      const s = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
      if (s.type !== type) throw Error('Expected electrostatic model');
      expect(s.vacuumPermittivity).toBe(options.vacuumPermittivity);
    }
});

it('retains a tiny differential field below the precision of the absolute voltage', () => {
  const s = createSparseElectrostatic(base);
  s.drivenPotential[0] = 1e8;
  s.nodeCharge[1] = 1e-20;
  const report = solveSparseElectrostatic(s);
  expect(s.potential[0]).toBe(s.potential[1]);
  const difference = 1e-20 / s.vacuumPermittivity;
  expect(s.relativePotential[1]).toBeCloseTo(difference, 22);
  expect(electrostaticResponse(s, 0).field[0]).toBeCloseTo(-difference, 22);
  expect(s.reaction[0]).toBeCloseTo(-1e-20, 31);
  expect(report.energy).toBeCloseTo(0.5e-20 * difference, 40);
  expect(report.balance).toBeCloseTo(0, 31);
});
