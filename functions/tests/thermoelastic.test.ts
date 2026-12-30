import { expect, it } from 'bun:test';
import {
  createThermal,
  createSparseThermal,
  createStructure,
  createSparseStructure,
  solveThermoelastic,
  stepThermoelastic,
  thermoelasticStress,
  thermalExpansionLoad,
  SparseSolveError,
} from '../src/index';

const points = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const ids = [0, 1, 2, 3];
const heat = {
  nodes: points.map((position) => ({ position, temperature: 20 })),
  elements: [{ nodes: ids, conductivity: 6, density: 3, specificHeat: 8, generation: 24 }],
};
const pinned = {
  gravity: [0, 0, 0],
  nodes: points.map((position, i) => ({ position, fixed: [i === 0, i <= 1, i <= 2] })),
  elements: [{ type: 'tetra' as const, nodes: ids, young: 3000, poisson: 0.25, density: 24 }],
};
const expansion = { coefficient: 0.001, referenceTemperature: 20 };

it('recovers free expansion without spurious stress or accumulated loads', () => {
  const t = createThermal(heat);
  t.temperature.fill(30);
  for (const create of [createStructure, createSparseStructure]) {
    const s = create(pinned);
    const { thermalLoad } = solveThermoelastic(s, t, expansion);
    // B^T C αΔT I times the element volume. Here 3λ+2μ = 6000 Pa.
    for (const i of [0, 1, 2]) expect(thermalLoad[i]).toBeCloseTo(-10, 10);
    for (const i of [3, 7, 11]) expect(thermalLoad[i]).toBeCloseTo(10, 10);
    for (let i = 0; i < 12; i++) expect(s.displacement[i]).toBeCloseTo(0.01 * s.rest[i]!, 12);
    const result = thermoelasticStress(s, t, 0, expansion);
    for (const v of result.elasticStrain.flat()) expect(v).toBeCloseTo(0, 12);
    for (const v of result.stress.flat()) expect(v).toBeCloseTo(0, 10);
    for (const v of s.reaction) expect(v).toBeCloseTo(0, 10);
    s.load[3] = 1;
    solveThermoelastic(s, t, expansion);
    const copy = s.displacement.slice();
    solveThermoelastic(s, t, expansion);
    expect(s.load[3]).toBe(1);
    for (let i = 0; i < 12; i++) expect(s.displacement[i]).toBeCloseTo(copy[i]!, 12);
    expect(s.reaction[0]).toBeCloseTo(-1, 10);
  }
});

it('integrates a nonuniform eigenstrain and recovers pointwise constrained stress', () => {
  const s = createSparseStructure({
    ...pinned,
    nodes: points.map((position) => ({ position, fixed: [true, true, true] })),
  });
  const t = createSparseThermal(heat);
  const material = { coefficient: [0.001], referenceTemperature: [20] };
  t.temperature[1] = 60;
  solveThermoelastic(s, t, material);
  expect(s.reaction[3]).toBeCloseTo(-10, 11);
  for (const [point, temperature] of [
    [[1, 0, 0], 60],
    [[0, 0, 0], 20],
    [[0.25, 0.25, 0.25], 30],
  ] as const) {
    const result = thermoelasticStress(s, t, 0, material, point);
    for (const i of [0, 1, 2])
      expect(result.stress[i]![i]).toBeCloseTo(-6 * (temperature - 20), 10);
    expect(result.vonMises).toBe(0);
  }
  expect(() => thermalExpansionLoad(s, t, { ...material, coefficient: [] })).toThrow('per element');
  expect(() => thermoelasticStress(s, t, 0, material, [1, 1, 1])).toThrow('outside tetrahedron');
  const permuted = createThermal({
    ...heat,
    elements: [{ ...heat.elements[0]!, nodes: [1, 0, 2, 3] }],
  });
  expect(() => solveThermoelastic(s, permuted, expansion)).toThrow('matching');
});

it('steps the same single-degree expansion oscillator for all dense and sparse pairings', () => {
  const part = {
    ...pinned,
    nodes: points.map((position, i) => ({ position, fixed: [i !== 1, true, true] })),
  };
  for (const create of [createStructure, createSparseStructure])
    for (const field of [createThermal, createSparseThermal]) {
      const s = create(part),
        t = field(heat);
      const dt = 0.1;
      let u = 0,
        v = 0;
      for (let i = 1; i <= 5; i++) {
        // 1 K/s uniform heating. Unit modal mass, k=(λ+2μ)V=600, force=ΔT.
        const force = i * dt;
        v = (v + dt * (force - 600 * u)) / (1 + dt * dt * 600);
        u += dt * v;
        const result = stepThermoelastic(s, t, dt, expansion);
        expect(result.thermalLoad[3]).toBeCloseTo(force, 11);
        expect(t.temperature[3]).toBeCloseTo(20 + i * dt, 11);
        expect(s.time).toBe(t.time);
        expect(s.displacement[3]).toBeCloseTo(u, 12);
        expect(s.velocity[3]).toBeCloseTo(v, 12);
      }
    }
});

it('preserves both accepted states on a failed mechanical or thermal substep', () => {
  const t = createSparseThermal(heat),
    s = createSparseStructure(pinned);
  stepThermoelastic(s, t, 0.1, expansion);
  s.load[10] = 3;
  const snapshot = () => [
    s.time,
    t.time,
    ...s.displacement,
    ...s.velocity,
    ...s.reaction,
    ...t.temperature,
    ...t.rate,
    ...t.reaction,
  ];
  const before = snapshot();
  expect(() =>
    stepThermoelastic(s, t, 0.1, expansion, { structure: { maxIterations: 1 } })
  ).toThrow(SparseSolveError);
  expect(snapshot()).toEqual(before);
  t.load[1] = 2;
  expect(() => stepThermoelastic(s, t, 0.1, expansion, { thermal: { maxIterations: 1 } })).toThrow(
    SparseSolveError
  );
  expect(snapshot()).toEqual(before);
  t.time += 1;
  expect(() => stepThermoelastic(s, t, 0.1, expansion)).toThrow('synchronized');
});
