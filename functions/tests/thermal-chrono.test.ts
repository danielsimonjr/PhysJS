import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createThermal,
  createSparseThermal,
  solveSparseThermal,
  solveThermal,
  stepSparseThermal,
  stepThermal,
  thermalPower,
  thermalResponse,
  type ThermalElement,
  type ThermalNode,
  type ThermalOptions,
} from '../src/index';

const table = (name: string) =>
  readFileSync(new URL('fixtures/chrono-thermal-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const nodes = table('nodes'),
  elements = table('elements');

function model(shape: number): ThermalOptions {
  if (shape === 2) {
    return {
      nodes: [
        { position: [0.1, -0.2, 0.05], temperature: 297 },
        { position: [1.2, 0.1, 0.2], temperature: 286 },
        { position: [-0.2, 0.95, 0.13], temperature: 303 },
        { position: [0.04, 0.3, 1.11], temperature: 310, fixed: true },
        { position: [0.03, 0.05, -0.85], temperature: 280, fixed: true },
      ],
      elements: [
        {
          nodes: [0, 1, 2, 3],
          density: 3,
          specificHeat: 8,
          conductivity: [
            [6, 1.2, -0.4],
            [1.2, 3, 0.8],
            [-0.4, 0.8, 5],
          ],
          generation: 24,
        },
        { nodes: [0, 2, 1, 4], density: 2, specificHeat: 3, conductivity: 4 },
      ],
      boundaries: [{ nodes: [0, 1, 3], flux: 5 }],
    };
  }
  const vertices: ThermalNode[] = [],
    tets: ThermalElement[] = [];
  for (const x of [0, 0.4, 1])
    for (const y of [0, 1])
      for (const z of [0, 1])
        vertices.push({ position: [x, y, z], temperature: x ? 293 : 321, fixed: x !== 0.4 });
  for (const s of [0, 1])
    for (const ids of [
      [0, 4, 6, 7],
      [0, 6, 2, 7],
      [0, 2, 3, 7],
      [0, 3, 1, 7],
      [0, 1, 5, 7],
      [0, 5, 4, 7],
    ])
      tets.push({
        nodes: ids.map((i) => i + 4 * s),
        density: s ? 6 : 3,
        specificHeat: 8,
        conductivity: s ? 12 : 4,
      });
  return { nodes: vertices, elements: tets };
}

it('matches Chrono 10 ChElementTetraCorot_4_P temperatures, rates, reactions and fluxes through a load change', () => {
  for (const create of [createThermal, createSparseThermal]) {
    let count = 0;
    for (const shape of [2, 3])
      for (const rate of [0, 2]) {
        const s = create(model(shape));
        for (let sample = rate ? 1 : 0; sample <= (rate ? 12 : 0); sample++) {
          if (shape === 2) s.load[1] = sample <= 4 ? 3.2 : 0;
          if (rate)
            for (let j = 0; j < rate; j++) {
              const result =
                s.type === 'thermal'
                  ? stepThermal(s, 0.1 / rate)
                  : stepSparseThermal(s, 0.1 / rate);
              expect(result.balance).toBeCloseTo(0, 8);
            }
          else {
            const result = s.type === 'thermal' ? solveThermal(s) : solveSparseThermal(s);
            expect(result.balance).toBeCloseTo(0, 8);
            if (shape === 3) {
              // Exact heat rate through a unit area, two slabs in series.
              const watts = 28 / (0.4 / 4 + 0.6 / 12);
              expect(s.temperature[4]).toBeCloseTo(321 - (watts * 0.4) / 4, 10);
              expect(s.reaction.slice(0, 4).reduce((a, b) => a + b, 0)).toBeCloseTo(watts, 10);
            }
          }
          const match = (r: number[]) => r[0] === shape && r[1] === rate && r[2] === sample;
          const power = thermalPower(s);
          for (const row of nodes.filter(match)) {
            const i = row[3]!;
            const actual = [
              s.temperature[i],
              s.rate[i],
              power.applied[i],
              s.capacity[i],
              power.internal[i],
              s.reaction[i],
            ];
            for (const [j, v] of actual.entries()) expect(v!).toBeCloseTo(row[4 + j]!, 8);
            count++;
          }
          for (const row of elements.filter(match)) {
            const i = row[3]!;
            const { gradient, flux } = thermalResponse(s, i);
            const actual = [s.elements[i]!.volume, ...gradient, ...flux];
            for (const [j, v] of actual.entries()) expect(v).toBeCloseTo(row[4 + j]!, 8);
            count++;
          }
        }
      }
    expect(count).toBe(186);
  }
});
