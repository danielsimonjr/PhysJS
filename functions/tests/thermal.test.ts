import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createThermal,
  createSparseThermal,
  solveThermal,
  solveSparseThermal,
  thermalEnergy,
  thermalPower,
  thermalResponse,
  stepThermal,
  stepSparseThermal,
  loadContinuum,
  serializeContinuum,
  SparseSolveError,
  type ThermalOptions,
  type ThermalNode,
  type ThermalElement,
  type ThermalIntegrator,
} from '../src/index';

const positions = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const tet = { nodes: [0, 1, 2, 3], conductivity: 6, density: 3, specificHeat: 8 };
const mesh = {
  nodes: positions.map((position, i) => ({ position, temperature: i === 0 ? 312 : 300 })),
  elements: [tet],
};

it('resolves exact insulated thermal modes and first and second order time convergence', () => {
  for (const capacityModel of ['lumped', 'consistent'] as const) {
    // C is identity when lumped. Its consistent eigenvalue on [3,-1,-1,-1] is 1/5.
    const lambda = capacityModel === 'lumped' ? 4 : 20;
    for (const method of ['backward-euler', 'crank-nicolson'] as const) {
      const error = (count: number) => {
        const h = 1 / (lambda * count);
        const s = createThermal({ ...mesh, capacityModel });
        const theta = method === 'crank-nicolson' ? 0.5 : 1;
        const factor = (1 - (1 - theta) * lambda * h) / (1 + theta * lambda * h);
        for (let i = 0; i < count; i++) {
          const report = stepThermal(s, h, method);
          expect(report.residual).toBeLessThan(1e-10);
          expect(report.balance).toBeCloseTo(0, 10);
          expect(thermalEnergy(s, 300)).toBeCloseTo(12, 10);
        }
        expect(s.temperature[0]).toBeCloseTo(303 + 9 * factor ** count, 10);
        return Math.abs(s.temperature[0]! - (303 + 9 / Math.E));
      };
      const ratio = error(8) / error(16);
      expect(ratio).toBeGreaterThan(method === 'crank-nicolson' ? 3.95 : 1.88);
      expect(ratio).toBeLessThan(method === 'crank-nicolson' ? 4.1 : 2.01);
    }
  }
});

it('includes constrained capacity coupling and thermostat work for changing temperatures', () => {
  const options = {
    ...mesh,
    capacityModel: 'consistent',
    nodes: positions.map((position, i) => ({ position, temperature: 300, fixed: i === 0 })),
  } as const;
  for (const create of [createThermal, createSparseThermal]) {
    const s = create(options);
    s.prescribed[0] = 310;
    // Each free equation is (0.8/h+1) ΔTf = (1-0.2/h) ΔT0.
    const report = s.type === 'thermal' ? stepThermal(s, 0.5) : stepSparseThermal(s, 0.5);
    const rise = 6 / 2.6;
    expect(s.temperature[1]).toBeCloseTo(300 + rise, 11);
    expect(s.rate[0]).toBeCloseTo(20, 12);
    expect(s.reaction[0]).toBeCloseTo(2 * (10 + 3 * rise), 10);
    expect(report.storagePower).toBeCloseTo(report.reactionPower, 11);
    expect(report.energy).toBeCloseTo(1210 + 3 * rise, 10);
    expect(report.residual).toBeLessThan(1e-10);
  }
});

it('assembles prescribed flux, point capacity, generation and consistent convection', () => {
  const s = createThermal({
    ...mesh,
    nodes: mesh.nodes.map((p, i) => ({ ...p, capacity: i ? 0 : 3 })),
    boundaries: [{ nodes: [2, 1, 0], flux: 8, convection: 12, ambient: 300 }],
  });
  // Half-square-metre face, convection block diagonal 1 and off-diagonal 1/2.
  expect([...thermalPower(s).convection]).toEqual([-12, -6, -6, 0]);
  expect(s.capacity[0]).toBeCloseTo(4, 13);
  s.generation[0] = 12;
  s.load[2] = 7;
  const energy = thermalEnergy(s, 300);
  const step = stepThermal(s, 0.01, 'crank-nicolson');
  expect(step.appliedPower).toBeCloseTo(13, 12);
  expect(thermalEnergy(s, 300) - energy).toBeCloseTo(
    0.01 * (step.appliedPower + step.convectionPower),
    11
  );
  expect(step.balance).toBeCloseTo(0, 10);
  s.generation[0] = 0;
  s.load[2] = 0;
  s.flux[0] = 24;
  s.ambient[0] = 293;
  const report = solveThermal(s);
  for (const v of s.temperature) expect(v).toBeCloseTo(295, 10);
  expect(report.convectionPower).toBeCloseTo(-12, 10);
  expect(s.time).toEqual(0.01);
  expect(s.rate.every((v) => v === 0)).toBe(true);
});

it('balances all prescribed temperatures and recovers an anisotropic patch flux for either winding', () => {
  for (const nodes of [
    [0, 1, 2, 3],
    [1, 0, 2, 3],
  ]) {
    const s = createSparseThermal({
      nodes: positions.map(([x, y, z]) => ({
        position: [x!, y!, z!],
        temperature: 20 + 2 * x! + 3 * y! - z!,
        fixed: true,
      })),
      elements: [
        {
          ...tet,
          nodes,
          conductivity: [
            [5, 1, 0],
            [1, 4, -1],
            [0, -1, 2],
          ],
        },
      ],
    });
    const report = solveSparseThermal(s);
    expect(report.linear?.freeDofs).toBe(0);
    expect(thermalResponse(s, 0).gradient).toEqual([2, 3, -1]);
    expect(thermalResponse(s, 0).flux).toEqual([-13, -15, 5]);
    expect(report.balance).toBeCloseTo(0, 12);
    expect(s.reaction[2]).toBeCloseTo(15 / 6, 13);
  }
});

it('assembles CSR above the dense limit and tests steady grounding component by component', () => {
  const blocks = 385;
  const nodes = Array.from({ length: blocks * 4 }, (_, i) => ({
    position: positions[i % 4]!.map((x, j) => (j ? x : x + 2 * Math.floor(i / 4))),
    temperature: i % 4 ? 0 : 10,
    fixed: i % 4 === 0,
  }));
  const elements = Array.from({ length: blocks }, (_, i) => ({
    ...tet,
    nodes: tet.nodes.map((j) => 4 * i + j),
  }));
  expect(() => createThermal({ nodes, elements })).toThrow('1536');
  const s = createSparseThermal({ nodes, elements });
  expect(s.conductance.nnz).toBe(10 * blocks);
  expect(s.capacityMatrix.nnz).toBe(4 * blocks);
  expect(solveSparseThermal(s).linear?.iterations).toBe(1);
  expect(s.temperature.at(-1)).toBeCloseTo(10, 11);
  const other = createSparseThermal({
    nodes: nodes.slice(0, 8).map((v, i) => ({ ...v, fixed: i === 0 })),
    elements: elements.slice(0, 2),
  });
  expect(() => solveSparseThermal(other)).toThrow('every component');
  expect(stepSparseThermal(other, 0.1).balance).toBeCloseTo(0, 11);
});

it('rejects invalid inputs and rolls back time, temperatures, rates and powers on failure', () => {
  const invalid: ThermalOptions[] = [
    { ...mesh, elements: [{ ...tet, nodes: [0, 1, 2, 2] }] },
    { ...mesh, elements: [tet, tet] },
    { ...mesh, nodes: [...mesh.nodes, { position: [0, 0, -1], temperature: 1 }] },
    {
      ...mesh,
      elements: [
        {
          ...tet,
          conductivity: [
            [1, 2, 0],
            [2, 1, 0],
            [0, 0, 1],
          ],
        },
      ],
    },
    {
      ...mesh,
      elements: [
        {
          ...tet,
          conductivity: [
            [1, 0, 0],
            [0.1, 1, 0],
            [0, 0, 1],
          ],
        },
      ],
    },
    { ...mesh, elements: [{ ...tet, specificHeat: 0 }] },
    { ...mesh, boundaries: [{ nodes: [2, 1, 0], convection: 1 }] },
    {
      ...mesh,
      boundaries: [
        { nodes: [2, 1, 0], flux: 2 },
        { nodes: [1, 2, 0], flux: 4 },
      ],
    },
    {
      ...mesh,
      nodes: [...mesh.nodes, { position: [0, 0, -1], temperature: 1 }],
      elements: [tet, { ...tet, nodes: [0, 1, 2, 4] }],
      boundaries: [{ nodes: [0, 1, 2] }],
    },
  ];
  for (const bad of invalid) expect(() => createThermal(bad)).toThrow();
  const s = createSparseThermal(mesh);
  stepSparseThermal(s, 0.1);
  s.load[1] = 10;
  const snapshot = () => [s.time, ...s.temperature, ...s.rate, ...s.reaction];
  const before = snapshot();
  expect(() => stepSparseThermal(s, 0.1, 'backward-euler', { maxIterations: 1 })).toThrow(
    SparseSolveError
  );
  expect(() => stepSparseThermal(s, 0)).toThrow();
  expect(() => stepSparseThermal(s, 0.1, 'explicit' as ThermalIntegrator)).toThrow();
  s.load[2] = Infinity;
  expect(() => stepSparseThermal(s, 0.1)).toThrow();
  expect(snapshot()).toEqual(before);
});

it('round-trips JSON and YAML thermal scenarios and loads the heating example', () => {
  for (const type of ['thermal', 'sparse-thermal'] as const)
    for (const format of ['json', 'yaml'] as const) {
      const model = loadContinuum(
        serializeContinuum({ version: 1, type, options: mesh }, format),
        format
      );
      expect(model.type).toBe(type);
    }
  const s = loadContinuum(
    readFileSync(new URL('../../examples/thermal.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  if (s.type !== 'sparse-thermal') throw Error('Expected thermal field');
  const report = solveSparseThermal(s);
  expect(report.appliedPower).toBeCloseTo(200 + Math.sqrt(3), 9);
  expect(report.balance).toBeCloseTo(0, 9);
});

it('converges under three-dimensional mesh refinement for a quadratic manufactured solution', () => {
  // T = 300 + x(1-x) and -div(6 grad T) = 12 throughout a unit cube.
  const exact = (x: number) => 300 + x * (1 - x);
  for (const n of [2, 4]) {
    const nodes: ThermalNode[] = [],
      elements: ThermalElement[] = [];
    const id = (x: number, y: number, z: number) => (x * (n + 1) + y) * (n + 1) + z;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= n; k++) {
          const position = [i / n, j / n, k / n];
          const fixed = position.some((x) => x === 0 || x === 1);
          nodes.push({ position, fixed, temperature: fixed ? exact(i / n) : 300 });
          if (i * j * k === 0) continue;
          const a = id(i - 1, j - 1, k - 1),
            d = id(i, j, k);
          for (const [dx, dy, dz] of [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ] as const) {
            const p = id(i - 1 + dx, j - 1 + dy, k - 1 + dz);
            for (const q of [id(i - dz, j - dx, k - dy), id(i - dy, j - dz, k - dx)])
              elements.push({ ...tet, generation: 12, nodes: [a, p, q, d] });
          }
        }
    const s = createSparseThermal({ nodes, elements });
    const report = solveSparseThermal(s, { relativeTolerance: 1e-12 });
    expect(report.reactionPower).toBeCloseTo(-12, 9);
    let maxT = 0,
      maxFlux = 0;
    for (const [j, e] of elements.entries()) {
      const x = e.nodes.reduce((sum, i) => sum + nodes[i]!.position[0]! / 4, 0);
      const actual = thermalResponse(s, j);
      maxT = Math.max(maxT, Math.abs(actual.temperature - exact(x)));
      maxFlux = Math.max(maxFlux, Math.abs(actual.flux[0]! + 6 * (1 - 2 * x)));
    }
    expect(maxT).toBeCloseTo(0.25 / n ** 2, 10);
    expect(maxFlux).toBeCloseTo(3 / n, 10);
  }
});
