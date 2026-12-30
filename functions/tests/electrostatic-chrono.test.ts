import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createElectrostatic,
  createSparseElectrostatic,
  solveElectrostatic,
  solveSparseElectrostatic,
  appliedElectrostaticCharge,
  electrodeCapacitance,
  electrostaticForces,
  electrostaticResponse,
  type ElectrostaticNode,
  type ElectrostaticElement,
  type ElectrostaticOptions,
} from '../src/index';

const table = (name: string) =>
  readFileSync(new URL('fixtures/chrono-electric-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const systems = table('systems'),
  vertices = table('nodes'),
  fields = table('elements');
const eps = 8.854187817e-12;
const dielectric = [
  [6, 1.2, -0.4],
  [1.2, 3, 0.8],
  [-0.4, 0.8, 5],
].map((row) => row.map((x) => eps * x));
function model(shape: number, step: number): ElectrostaticOptions {
  const voltage = [-20, 0, 1, 120, 800, 120, 120][step]!;
  const vacuumPermittivity = eps;
  if (shape === 1)
    return {
      vacuumPermittivity,
      nodes: [
        { position: [0.1, -0.2, 0.05] },
        { position: [1.2, 0.1, 0.2], charge: 1e-13 },
        { position: [-0.2, 0.95, 0.13] },
        { position: [0.04, 0.3, 1.11] },
        { position: [0.03, 0.05, -0.85] },
      ],
      elements: [
        { nodes: [0, 1, 2, 3], permittivity: dielectric, chargeDensity: 1.2e-11 },
        { nodes: [0, 2, 1, 4], permittivity: eps * 4 },
      ],
      surfaces: [{ nodes: [0, 1, 3], chargeDensity: -3e-12 }],
      electrodes: [
        { nodes: [3], potential: voltage },
        { nodes: [4], potential: -3 },
      ],
    };
  const nodes: ElectrostaticNode[] = [],
    elements: ElectrostaticElement[] = [];
  const X =
    shape === 0
      ? [0, 0.0008, 0.002 + (step === 5 ? -1e-8 : step === 6 ? 1e-8 : 0)]
      : shape === 2
        ? [0, 0.0002, 0.0008, 0.0017, 0.002]
        : [0, 0.02];
  for (const x of X)
    for (const y of [0, 0.08]) for (const z of [0, 0.03]) nodes.push({ position: [x, y, z] });
  for (let i = 1; i < X.length; i++)
    for (const tet of [
      [0, 4, 6, 7],
      [0, 6, 2, 7],
      [0, 2, 3, 7],
      [0, 3, 1, 7],
      [0, 1, 5, 7],
      [0, 5, 4, 7],
    ]) {
      const ids = tet.map((j) => j + 4 * (i - 1));
      if (shape === 3) elements.push({ nodes: ids, permittivity: dielectric });
      else if (X[i]! <= 0.0008) elements.push({ nodes: ids, relativePermittivity: 2 });
      else elements.push({ nodes: ids, permittivity: 6 * eps });
    }
  const drive =
    shape === 0
      ? [0, voltage]
      : step < 3
        ? [0, 1, 2].map((i) => Number(step === i))
        : step === 3
          ? [-4, 47.5, 120]
          : [10, 10, 10];
  const electrodes = drive.map((potential, i) => ({
    potential,
    nodes:
      shape === 3
        ? [
            [0, 2],
            [4, 6],
            [3, 7],
          ][i]!
        : [0, 1, 2, 3].map((k) => 8 * i + k),
  }));
  return { nodes, elements, electrodes, vacuumPermittivity };
}

it('reproduces Chrono 10 electrostatic field energy, charge, and electrode voltages', () => {
  for (const create of [createElectrostatic, createSparseElectrostatic]) {
    let rows = 0;
    for (const row of systems) {
      const shape = row[0]!,
        step = row[1]!;
      const s = create(model(shape, step));
      const report =
        s.type === 'electrostatic' ? solveElectrostatic(s) : solveSparseElectrostatic(s);
      expect(report.energy).toBeCloseTo(row[2]!, 16);
      expect(report.balance).toBeCloseTo(0, 18);
      for (const [j, r] of report.electrodes.entries())
        expect(r.charge).toBeCloseTo(row[3 + j]!, 18);
      rows++;
      const match = (r: number[]) => r[0] === shape && r[1] === step;
      const applied = appliedElectrostaticCharge(s);
      for (const node of vertices.filter(match)) {
        const i = node[2]!;
        expect(s.potential[i]).toBeCloseTo(node[3]!, 8);
        expect(applied[i]).toBeCloseTo(node[4]!, 23);
        expect(s.reaction[i]).toBeCloseTo(node[6]!, 18);
        rows++;
      }
      for (const element of fields.filter(match)) {
        const i = element[2]!;
        const { field, displacement, energy } = electrostaticResponse(s, i);
        for (const j of [0, 1, 2]) {
          expect(field[j]).toBeCloseTo(element[4 + j]!, 7);
          expect(displacement[j]).toBeCloseTo(element[7 + j]!, 16);
        }
        expect(energy).toBeCloseTo(element[10]!, 16);
        rows++;
      }
      if (shape === 0 && step === 3) {
        const load = electrostaticForces(s);
        const normal = s.electrodes[1]!.nodes.reduce((r, i) => r + load[3 * i]!, 0);
        const derivative = (systems[6]![2]! - systems[5]![2]!) / 2e-8;
        expect(normal / derivative).toBeCloseTo(1, 8);
      }
    }
    expect(rows).toBe(64);
  }
});

it('recovers native unit-voltage capacitances and inverts a measured electrode charge to find its voltage', () => {
  for (const shape of [2, 3]) {
    const input = model(shape, 3);
    const data = systems.filter((r) => r[0] === shape);
    const C = electrodeCapacitance(createSparseElectrostatic(input)).matrix;
    for (const i of [0, 1, 2]) {
      expect(C[i]!.reduce((sum, v) => sum + v, 0)).toBeCloseTo(0, 20);
      for (const j of [0, 1, 2]) {
        expect(C[i]![j]).toBeCloseTo(data[j]![3 + i]!, 20);
        expect(C[i]![j]).toBeCloseTo(C[j]![i]!, 20);
      }
      const charge = data[3]![3 + i]!;
      const electrodes = input.electrodes.map((e, j) => (i === j ? { nodes: e.nodes, charge } : e));
      const s = createSparseElectrostatic({ ...input, electrodes });
      const r = solveSparseElectrostatic(s);
      expect(r.electrodes[i]!.charge).toBeCloseTo(charge, 19);
      expect(r.electrodes[i]!.potential).toBeCloseTo(input.electrodes[i]!.potential!, 8);
    }
  }
});
