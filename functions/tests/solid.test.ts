import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSolid,
  createStructure,
  loadContinuum,
  serializeContinuum,
  solidResponse,
  solidModes,
  solveSolid,
  stepSolid,
} from '../src/continuum';

const fixed = [true, true, true];
const xFree = [false, true, true];
const nodes = [
  { position: [0, 0, 0], fixed },
  { position: [1, 0, 0], fixed: xFree },
  { position: [0, 1, 0], fixed },
  { position: [0, 0, 1], fixed },
];
const tetra = {
  type: 'tetra',
  nodes: [0, 1, 2, 3],
  young: 6000,
  poisson: 0.25,
  density: 24,
} as const;
const bar = { type: 'truss', nodes: [0, 1], area: 1, young: 4, density: 2 } as const;

for (const material of ['neo-hookean', 'stvk'] as const) {
  describe(material, () => {
    it('has the linear tangent at rest and zero stress after a 90° rotation and translation', () => {
      const options = { nodes, elements: [tetra, bar] };
      const solid = createSolid({ ...options, material });
      const { stiffness } = createStructure(options);
      const { tangent } = solidResponse(solid);
      for (const [i, row] of tangent.entries()) {
        for (const [j, value] of row.entries()) expect(value).toBeCloseTo(stiffness[i]![j]!, 10);
      }
      for (const [a, { position }] of nodes.entries()) {
        const [x, y] = position as [number, number, number];
        solid.displacement.set([3 - y - x, 5 + x - y, 1], 3 * a);
      }
      const response = solidResponse(solid);
      expect(response.elastic).toBeCloseTo(0, 12);
      expect(Math.hypot(...response.internal)).toBeCloseTo(0, 12);
      expect(response.elements[0]).toMatchObject({ jacobian: 1 });
    });

    it('matches the energy gradient and its finite difference tangent on a skew mixed mesh', () => {
      const mesh = createSolid({
        material,
        nodes: [...nodes.slice(0, 3), { position: [0.2, -0.1, 1.1], fixed }],
        elements: [
          { ...tetra, nodes: [2, 1, 0, 3] },
          { ...bar, young: 700, nodes: [1, 3] },
        ],
      });
      const u = Float64Array.of(0.1, -0.05, 0.2, 0.35, 0.24, 0, 0.14, 0.1, -0.2, 0.1, 0.08, 0.02);
      const { internal, tangent } = solidResponse(mesh, u);
      const h = 1e-5;
      for (let i = 0; i < u.length; i++) {
        const plus = u.slice(),
          minus = u.slice();
        plus[i]! += h;
        minus[i]! -= h;
        const a = solidResponse(mesh, plus),
          b = solidResponse(mesh, minus);
        expect((a.elastic - b.elastic) / (2 * h)).toBeCloseTo(internal[i]!, 5);
        for (let j = 0; j < u.length; j++) {
          expect((a.internal[j]! - b.internal[j]!) / (2 * h)).toBeCloseTo(tangent[j]![i]!, 5);
          expect(tangent[j]![i]!).toBeCloseTo(tangent[i]![j]!, 10);
        }
      }
      expect(Math.hypot(...mesh.displacement)).toBe(0);
    });

    it('matches the analytic stress and support reaction at 50% constrained extension', () => {
      const mesh = createSolid({ material, nodes, elements: [tetra] });
      // μ = λ = 2400 Pa, F = diag(1.5, 1, 1), reference volume = 1/6 m³.
      const stretch = 1.5;
      const stress =
        material === 'stvk'
          ? 3600 * stretch * (stretch ** 2 - 1)
          : 2400 * (stretch + (Math.log(stretch) - 1) / stretch);
      mesh.load[3] = stress / 6;
      const result = solveSolid(mesh, { steps: 5 });
      expect(result.residual).toBeLessThan(1e-6);
      expect(mesh.displacement[3]).toBeCloseTo(stretch - 1, 8);
      expect(mesh.reaction[0]).toBeCloseTo(-stress / 6, 6);
      const e = solidResponse(mesh).elements[0]!;
      if (e.type !== 'tetra') throw Error();
      expect(e.stress[0]![0]).toBeCloseTo(stress, 5);
      expect(e.piola[0]![0]).toBeCloseTo(stress, 5);
    });
  });
}

describe('finite-deformation Newton solver', () => {
  it('backtracks past an inverted trial in compression and serializes the initial conditions', () => {
    const solid = loadContinuum(
      readFileSync(new URL('../../examples/solid.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (solid.type !== 'solid') throw Error();
    const report = solveSolid(solid);
    expect(report.backtracks).toBeGreaterThan(0);
    expect(report.residual).toBeLessThan(1e-5);
    const stretch = 1 + solid.displacement[3]!;
    expect(stretch).toBeGreaterThan(0);
    expect(400 * (stretch + (Math.log(stretch) - 1) / stretch)).toBeCloseTo(-1500, 5);
    const text = serializeContinuum({
      version: 1,
      type: 'solid',
      options: { nodes, elements: [tetra], material: 'stvk' },
    });
    expect(loadContinuum(text)).toMatchObject({ type: 'solid', material: 'stvk' });
  });

  it('balances a two-bar truss at large rotation', () => {
    const tension = 4 * (Math.sqrt(5 / 2) - 1);
    const mesh = createSolid({
      nodes: [
        { position: [-1, 0, 0], fixed },
        {
          position: [0, 1, 0],
          fixed: [true, false, true],
          load: [0, (4 * tension) / Math.sqrt(5), 0],
        },
        { position: [1, 0, 0], fixed },
      ],
      elements: [bar, { ...bar, nodes: [1, 2] }],
    });
    solveSolid(mesh);
    expect(mesh.displacement[4]).toBeCloseTo(1, 8);
    expect(mesh.reaction[1]! + mesh.reaction[7]!).toBeCloseTo(-mesh.load[4]!, 8);
    const e = solidResponse(mesh).elements[0]!;
    if (e.type !== 'truss') throw Error();
    expect(e.force).toBeCloseTo(tension, 8);
  });

  it('preserves imposed support displacements and recovers reactions', () => {
    const mesh = createSolid({ nodes: [nodes[0]!, { ...nodes[1]!, fixed }], elements: [bar] });
    mesh.displacement[3] = 0.25;
    solveSolid(mesh);
    expect(mesh.reaction[3]).toBe(1);
    expect(mesh.reaction[0]).toBe(-1);
  });

  it('converges to an axial oscillator with backward Euler time refinement', () => {
    const error = (steps: number) => {
      const mesh = createSolid({ nodes: nodes.slice(0, 2), elements: [bar] });
      mesh.displacement[3] = 0.1;
      stepSolid(mesh, 0.5, { steps });
      expect(mesh.time).toBe(0.5);
      expect(0.5 * mesh.velocity[3]! ** 2 + solidResponse(mesh).elastic).toBeLessThan(0.02);
      return Math.abs(mesh.displacement[3]! - 0.1 * Math.cos(1));
    };
    expect(error(100)).toBeLessThan(0.55 * error(50));
  });

  it('rejects invalid input and preserves state after failure', () => {
    const mesh = createSolid({ nodes, elements: [tetra] });
    expect(() =>
      loadContinuum('{"version":1,"type":"solid","options":{"material":"bad"}}')
    ).toThrow();
    expect(() => solveSolid(mesh, { steps: 0 })).toThrow();
    expect(() => stepSolid(mesh, -1)).toThrow();
    mesh.displacement[3] = -1.1;
    expect(() => solidResponse(mesh)).toThrow(/inverted/);
    mesh.displacement[3] = 0.1;
    mesh.velocity[3] = 2;
    mesh.reaction[0] = -10;
    expect(() => stepSolid(mesh, 1, { steps: 2, maxIterations: 1 })).toThrow(/limit/);
    expect(mesh.displacement[3]).toBe(0.1);
    expect(mesh.velocity[3]).toBe(2);
    expect(mesh.reaction[0]).toBe(-10);
    expect(mesh.time).toBe(0);
  });
});

it('predicts transverse frequency from prestress and rejects unstable compression', () => {
  const s = createSolid({
    nodes: [nodes[0]!, { position: [1, 0, 0], fixed: [true, false, true] }],
    elements: [bar],
  });
  s.displacement[3] = 0.25;
  solveSolid(s);
  expect(solidModes(s)[0]!.frequency).toBeCloseTo(Math.sqrt(1 / 1.25) / (2 * Math.PI), 12);
  s.displacement[3] = -0.2;
  expect(() => solidModes(s)).toThrow(/eigenvalue/);
});
