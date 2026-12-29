import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createPlastic,
  createStructure,
  loadContinuum,
  plasticResponse,
  serializeContinuum,
  solvePlastic,
  stepPlastic,
  type PlasticOptions,
} from '../src/continuum';

const fixed = [true, true, true];
const xFree = [false, true, true];
const nodes = [
  { position: [0, 0, 0], fixed },
  { position: [1, 0, 0], fixed: xFree },
  { position: [0, 1, 0], fixed: [true, false, true] },
  { position: [0, 0, 1], fixed: [true, true, false] },
];
const material = { young: 100000, density: 2, yieldStress: 100, hardening: 10000 };
const bar = { type: 'truss', nodes: [0, 1], area: 1, ...material } as const;
const tetra = { type: 'tetra', nodes: [0, 1, 2, 3], poisson: 0.25, ...material } as const;
const allFixed = nodes.map((n) => ({ ...n, fixed }));
const axial = () => createPlastic({ nodes: nodes.slice(0, 2), elements: [bar] });

describe('incremental plasticity', () => {
  it('localizes permanent elongation in the lower-yield element and unloads elastically', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/plastic.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'plastic') throw Error();
    const result = solvePlastic(s, { steps: 5 });
    expect(result.residual).toBeLessThan(1e-8);
    expect(s.displacement[3]).toBeCloseTo(0.0021, 12);
    expect(s.displacement[6]).toBeCloseTo(0.0032, 12);
    expect(s.reaction[0]).toBeCloseTo(-110, 9);
    expect(s.history[0]!.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
    expect(s.history[1]!.equivalentPlasticStrain).toBe(0);
    const response = plasticResponse(s);
    expect(response.hardening).toBeCloseTo(0.005, 12);
    expect(response.elastic).toBeCloseTo(0.121, 12);
    expect(response.dissipated).toBeCloseTo(0.1, 12);
    s.load.fill(0);
    solvePlastic(s, { steps: 4 });
    expect(s.displacement[6]).toBeCloseTo(0.001, 12);
    expect(plasticResponse(s).elastic).toBeCloseTo(0, 12);
    expect(plasticResponse(s).dissipated).toBeCloseTo(0.1, 12);
  });

  it('follows the analytical loading, unloading and reverse-yield branches under displacement control', () => {
    const s = createPlastic({ nodes: allFixed.slice(0, 2), elements: [bar] });
    const states = [
      [0.0005, 50, 0, 0],
      [0.0021, 110, 0.001, 0.001],
      [0.001, 0, 0.001, 0.001],
      [-0.0001, -110, 0.001, 0.001],
      [-0.0012, -120, 0, 0.002],
      [0, 0, 0, 0.002],
    ] as const;
    let loss = 0;
    for (const [strain, stress, plasticStrain, alpha] of states) {
      s.prescribed[3] = strain;
      solvePlastic(s, { steps: 3 });
      const response = plasticResponse(s),
        e = response.elements[0]!;
      if (e.type !== 'truss') throw Error();
      expect(s.reaction[3]).toBeCloseTo(stress, 9);
      expect(e.stress).toBeCloseTo(stress, 9);
      expect(e.elasticStrain).toBeCloseTo(stress / bar.young, 12);
      expect(e.plasticStrain).toBeCloseTo(plasticStrain, 12);
      expect(e.equivalentPlasticStrain).toBeCloseTo(alpha, 12);
      expect(e.yieldStress).toBeCloseTo(100 + 10000 * alpha, 9);
      expect(response.dissipated).toBeGreaterThanOrEqual(loss);
      loss = response.dissipated;
    }
  });

  it('matches 3D uniaxial stress and permanent lateral contraction, independent of tetrahedron winding', () => {
    for (const ids of [
      [0, 1, 2, 3],
      [2, 1, 0, 3],
    ]) {
      const s = createPlastic({ nodes, elements: [{ ...tetra, nodes: ids }] });
      s.load[3] = 110 / 6;
      solvePlastic(s, { steps: 5 });
      const r = plasticResponse(s),
        e = r.elements[0]!;
      if (e.type !== 'tetra') throw Error();
      expect(e.stress[0]![0]).toBeCloseTo(110, 8);
      expect(e.stress[1]![1]).toBeCloseTo(0, 8);
      expect(e.stress[2]![2]).toBeCloseTo(0, 8);
      expect(e.vonMises).toBeCloseTo(e.yieldStress, 8);
      expect(e.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
      expect(e.strain[0]![0]).toBeCloseTo(0.0021, 12);
      expect(e.strain[1]![1]).toBeCloseTo(-0.000775, 12);
      expect(e.plasticStrain[2]![2]).toBeCloseTo(-0.0005, 12);
      s.load.fill(0);
      solvePlastic(s, { steps: 4 });
      expect(s.displacement[3]).toBeCloseTo(0.001, 12);
      expect(s.displacement[7]).toBeCloseTo(-0.0005, 12);
      expect(s.displacement[11]).toBeCloseTo(-0.0005, 12);
      expect(plasticResponse(s).dissipated).toBeCloseTo(r.dissipated, 12);
    }
  });

  it('sustains forward and reversed perfect-plastic shear with a prescribed JSON target', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/plastic-shear.json', import.meta.url), 'utf8')
    );
    if (s.type !== 'plastic') throw Error();
    const tau = 100 / Math.sqrt(3);
    const alpha = (0.003 - tau / 40000) / Math.sqrt(3);
    for (const sign of [1, -1]) {
      s.prescribed[6] = sign * 0.003;
      solvePlastic(s, { steps: 6 });
      const e = plasticResponse(s).elements[0]!;
      if (e.type !== 'tetra') throw Error();
      expect(e.stress[0]![1]).toBeCloseTo(sign * tau, 10);
      expect(e.plasticStrain[1]![0]).toBeCloseTo((sign * Math.sqrt(3) * alpha) / 2, 12);
      expect(e.equivalentPlasticStrain).toBeCloseTo((sign === 1 ? 1 : 3) * alpha, 12);
      expect(s.reaction[6]).toBeCloseTo((sign * tau) / 6, 10);
    }
  });

  it('matches the four published MOOSE J2 hydrostatic, extension and compression regression stresses', () => {
    // idaholab/moose 5c358bfd900d49d32734012f541f61d419a518f1, modules/solid_mechanics/test/tests/j2_plasticity/gold
    const cases = [
      ['small_deform1', [1, 1, 1], 1, [2, 2, 2]],
      ['small_deform2', [0, 0, 3.5], 1, [2, 2, 3]],
      ['small_deform3', [-3.5, 0, 0], 1, [-3, -2, -2]],
      ['hard1', [-2.5, 0, 0], 2, [-3, -1, -1]],
    ] as const;
    for (const [, microstrain, yieldStress, expected] of cases) {
      const s = createPlastic({
        nodes: allFixed,
        elements: [{ ...tetra, young: 2e6, poisson: 0, yieldStress, hardening: 0 }],
      });
      for (let i = 0; i < 3; i++) s.prescribed[3 + 4 * i] = microstrain[i]! * 1e-6;
      solvePlastic(s);
      const e = plasticResponse(s).elements[0]!;
      if (e.type !== 'tetra') throw Error();
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          expect(e.stress[i]![j]).toBeCloseTo(i === j ? expected[i]! : 0, 11);
      expect(e.vonMises).toBeLessThanOrEqual(yieldStress + 1e-10);
      expect(
        e.plasticStrain[0]![0]! + e.plasticStrain[1]![1]! + e.plasticStrain[2]![2]!
      ).toBeCloseTo(0, 14);
    }
  });

  it('recovers the elastic tangent at rest and the exact plastic Jacobian after nonproportional loading', () => {
    const s = createPlastic({ nodes: allFixed, elements: [tetra, bar] });
    const linear = createStructure({
      nodes: allFixed,
      elements: [
        { type: 'tetra', nodes: tetra.nodes, poisson: 0.25, density: 2, young: 100000 },
        { type: 'truss', nodes: bar.nodes, area: 1, density: 2, young: 100000 },
      ],
    });
    const initial = plasticResponse(s);
    for (const [i, row] of initial.tangent.entries())
      for (const [j, value] of row.entries())
        expect(value).toBeCloseTo(linear.stiffness[i]![j]!, 8);
    s.prescribed[3] = 0.003;
    solvePlastic(s);
    const prior = structuredClone(s.history);
    const u = s.displacement.slice();
    u[3] = 0.004;
    u[4] = 0.003;
    u[8] = -0.002;
    u[11] = -0.003;
    const r = plasticResponse(s, u);
    for (const e of r.elements) expect(e.increment).toBeGreaterThan(0);
    const h = 1e-8;
    for (let i = 0; i < u.length; i++) {
      const plus = u.slice(),
        minus = u.slice();
      plus[i]! += h;
      minus[i]! -= h;
      const a = plasticResponse(s, plus),
        b = plasticResponse(s, minus);
      for (let j = 0; j < u.length; j++) {
        expect((a.internal[j]! - b.internal[j]!) / (2 * h)).toBeCloseTo(r.tangent[j]![i]!, 4);
        expect(r.tangent[i]![j]).toBeCloseTo(r.tangent[j]![i]!, 9);
      }
    }
    expect(s.history).toEqual(prior);
  });

  it('preserves affine uniaxial tension in a 48-tetrahedron mesh through yield and unloading', () => {
    const grid = Array.from({ length: 27 }, (_, i) => {
      const x = i % 3,
        y = Math.floor(i / 3) % 3,
        z = Math.floor(i / 9);
      return {
        position: [x / 2, y / 2, z / 2],
        fixed: [x === 0, y === 0, z === 0],
        load: [0, 0, 0],
      };
    });
    const elements = [];
    for (let y = 0; y < 2; y++)
      for (let z = 0; z < 2; z++) {
        const a = 3 * y + 9 * z;
        for (const i of [a + 2, a + 5, a + 14, a + 2, a + 11, a + 14])
          grid[i]!.load[0]! += 110 / 24;
        for (let x = 0; x < 2; x++)
          for (const i of [1, 3, 9])
            for (const j of [1, 3, 9])
              if (i !== j)
                elements.push({ ...tetra, nodes: [a + x, a + x + i, a + x + i + j, a + x + 13] });
      }
    const s = createPlastic({ nodes: grid, elements });
    solvePlastic(s, { steps: 4 });
    for (const [i, p] of grid.entries()) {
      expect(s.displacement[3 * i]).toBeCloseTo(0.0021 * p.position[0]!, 10);
      expect(s.displacement[3 * i + 1]).toBeCloseTo(-0.000775 * p.position[1]!, 10);
      expect(s.displacement[3 * i + 2]).toBeCloseTo(-0.000775 * p.position[2]!, 10);
    }
    for (const e of s.history) expect(e.equivalentPlasticStrain).toBeCloseTo(0.001, 10);
    expect(plasticResponse(s).dissipated).toBeCloseTo(0.1, 10);
    s.load.fill(0);
    solvePlastic(s);
    expect(s.displacement[3 * 26]).toBeCloseTo(0.001, 10);
    expect(Math.hypot(...plasticResponse(s).internal)).toBeLessThan(1e-8);
  });
});

describe('plastic dynamics and failure handling', () => {
  it('matches one analytical backward Euler update after yielding', () => {
    const s = axial();
    s.load[3] = 131; // σ = 110 Pa and m Δv/h = 21 N.
    stepPlastic(s, 0.01);
    expect(s.displacement[3]).toBeCloseTo(0.0021, 12);
    expect(s.velocity[3]).toBeCloseTo(0.21, 12);
    expect(s.reaction[0]).toBeCloseTo(-110, 10);
    expect(s.time).toBe(0.01);
    expect(s.history[0]!.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
  });

  it('balances inertia and J2 shear in a transient tetrahedron', () => {
    const s = createPlastic({
      nodes: allFixed.map((n, i) => (i === 2 ? { ...n, fixed: xFree } : n)),
      elements: [tetra],
    });
    const dt = 0.01;
    const tau = 110 / Math.sqrt(3);
    const gamma = tau / 40000 + Math.sqrt(3) * 0.001;
    s.load[6] = tau / 6 + gamma / (12 * dt ** 2);
    stepPlastic(s, dt);
    const e = plasticResponse(s).elements[0]!;
    if (e.type !== 'tetra') throw Error();
    expect(s.displacement[6]).toBeCloseTo(gamma, 12);
    expect(s.reaction[4]).toBeCloseTo(tau / 6, 10);
    expect(e.vonMises).toBeCloseTo(110, 9);
    expect(e.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
    expect(e.strain[0]![1]).toBeCloseTo(gamma / 2, 12);
    expect(e.plasticStrain[1]![0]).toBeCloseTo(Math.sqrt(3) * 0.0005, 12);
    expect(e.stress[1]![0]).toBeCloseTo(tau, 10);
  });

  it('balances imposed support acceleration and damping during a dynamic ramp', () => {
    const s = createPlastic({ nodes: allFixed.slice(0, 2), elements: [bar], damping: 2 });
    s.prescribed[3] = 0.0021;
    stepPlastic(s, 0.01);
    expect(s.velocity[3]).toBeCloseTo(0.21, 12);
    expect(s.reaction[3]).toBeCloseTo(131.42, 10);
    s.prescribed[3] = 0.0063;
    stepPlastic(s, 0.02, { steps: 2 });
    expect(s.velocity[3]).toBeCloseTo(0.21, 12);
    expect(s.reaction[3]! + s.reaction[0]!).toBeCloseTo(0.42, 10);
  });

  it('rolls back earlier converged increments after a later failure and permits retry', () => {
    for (const dynamic of [false, true]) {
      const s = axial();
      s.load[3] = dynamic ? 105 : 110;
      const before = structuredClone(s);
      const run = (maxIterations: number) =>
        dynamic
          ? stepPlastic(s, 0.02, { steps: 2, maxIterations })
          : solvePlastic(s, { steps: 2, maxIterations });
      expect(() => run(1)).toThrow(/iteration limit/);
      expect(s).toEqual(before);
      run(12);
      expect(s.history[0]!.equivalentPlasticStrain).toBeGreaterThan(0);
    }
  });

  it('discards plastic flow from completed increments when a later bar collapses', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/plastic.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'plastic') throw Error();
    solvePlastic(s);
    expect(s.history[0]!.equivalentPlasticStrain).toBeCloseTo(0.001, 12);
    s.load[6] = 220;
    const before = structuredClone(s);
    // The first bar flows at 165 N. The perfect-plastic second bar cannot carry 220 N.
    expect(() => solvePlastic(s, { steps: 2 })).toThrow();
    expect(s).toEqual(before);
    s.load.fill(0);
    solvePlastic(s);
    expect(s.displacement[6]).toBeCloseTo(0.001, 12);
  });

  it('rejects unsustainable perfect plastic loads and invalid inputs, and round-trips JSON', () => {
    const options: PlasticOptions = {
      nodes: nodes.slice(0, 2),
      elements: [{ ...bar, hardening: 0 }],
    };
    const text = serializeContinuum({ version: 1, type: 'plastic', options });
    const s = loadContinuum(text);
    if (s.type !== 'plastic') throw Error();
    s.load[3] = 120;
    expect(() => solvePlastic(s)).toThrow();
    expect(s.history[0]!.equivalentPlasticStrain).toBe(0);
    s.prescribed[3] = 0.1;
    expect(() => solvePlastic(s)).toThrow(/fixed/);
    expect(() => createPlastic({ ...options, elements: [{ ...bar, yieldStress: 0 }] })).toThrow();
    expect(() => createPlastic({ ...options, elements: [{ ...bar, hardening: -1 }] })).toThrow();
    expect(() =>
      createPlastic({
        ...options,
        nodes: [nodes[0]!, { ...nodes[1]!, prescribed: [0.01, 0, 0] }],
      })
    ).toThrow(/fixed/);
    expect(() => stepPlastic(s, 0)).toThrow();
    expect(() => plasticResponse(s, new Float64Array(1))).toThrow();
  });
});
