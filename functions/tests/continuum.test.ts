import { describe, expect, it } from 'bun:test';
import { addBody, getLinearVelocity, getAngularVelocity } from '../src/world/bodies';
import { createWorld } from '../src/world/create-world';
import { addCollider } from '../src/world/colliders';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createGranular,
  stepGranular,
  solveStatic,
  stepStructure,
  structureEnergy,
  elementStress,
  structureModes,
  coupleFluid,
  loadContinuum,
  createFluid,
  fluidTimeStep,
  stepFluid,
  serializeContinuum,
} from '../src/continuum';
const example = (name: string) =>
  readFileSync(new URL('../../examples/' + name, import.meta.url), 'utf8');
const fixed = [true, true, true];
const bar = { type: 'truss', nodes: [0, 1], density: 2, area: 1, young: 4 } as const;
const axial = [
  { position: [0, 0, 0], fixed },
  { position: [1, 0, 0], fixed: [false, true, true] },
];
describe('linear structural analysis', () => {
  it('matches FL/EA, work, reactions and distributed mass for a 2 m steel bar', () => {
    const s = loadContinuum(example('truss.yaml'), 'yaml');
    if (s.type !== 'structure') throw Error();
    solveStatic(s);
    expect(s.displacement[3]).toBeCloseTo(0.0001, 12);
    expect(s.reaction[0]).toBeCloseTo(-10000, 9);
    expect(s.mass[1]).toBeCloseTo(7.85, 12);
    expect(structureEnergy(s).elastic).toBeCloseTo(0.5, 12);
    expect(elementStress(s)[0]).toMatchObject({ type: 'truss', stress: 1e7, force: 1e4 });
    const [mode] = structureModes(s);
    expect(mode!.frequency).toBeCloseTo(Math.sqrt(1e8 / 7.85) / (2 * Math.PI), 9);
    expect(mode!.shape[3]! ** 2 * 7.85).toBeCloseTo(1, 12);
    stepStructure(s, 0.01);
    expect(s.displacement[3]).toBeCloseTo(0.0001, 12);
  });
  it('converges to the analytic harmonic oscillator solution with decreasing backward Euler step size', () => {
    const error = (n: number) => {
      const s = createStructure({ nodes: axial, elements: [bar] });
      s.displacement[3] = 0.01;
      const initial = structureEnergy(s);
      for (let i = 0; i < n; i++) stepStructure(s, 0.5 / n);
      expect(s.time).toBeCloseTo(0.5, 12);
      const final = structureEnergy(s);
      expect(final.elastic + final.kinetic).toBeLessThan(initial.elastic);
      return Math.abs(s.displacement[3]! - 0.01 * Math.cos(1));
    };
    expect(error(100)).toBeLessThan(error(50) * 0.55);
  });
  it('recovers constant stress and Poisson contraction in a tetrahedron regardless of winding', () => {
    for (const indices of [
      [0, 1, 2, 3],
      [2, 1, 0, 3],
    ]) {
      const s = createStructure({
        nodes: [
          { position: [0, 0, 0], fixed },
          { position: [1, 0, 0], fixed: [false, true, true], load: [1, 0, 0] },
          { position: [0, 1, 0], fixed: [false, false, true] },
          { position: [0, 0, 1] },
        ],
        elements: [{ type: 'tetra', nodes: indices, density: 24, young: 6000, poisson: 0.25 }],
      });
      solveStatic(s);
      expect(s.displacement[3]).toBeCloseTo(0.001, 12);
      expect(s.displacement[7]).toBeCloseTo(-0.00025, 12);
      expect(s.displacement[11]).toBeCloseTo(-0.00025, 12);
      expect(s.reaction[0]).toBeCloseTo(-1, 12);
      expect(s.mass[0]).toBeCloseTo(1, 12);
      const stress = elementStress(s)[0]!;
      if (stress.type !== 'tetra') throw Error();
      expect(stress.vonMises).toBeCloseTo(6, 12);
      expect(stress.stress[0]![0]).toBeCloseTo(6, 12);
      expect(stress.stress[1]![1]).toBeCloseTo(0, 12);
    }
  });
  it('rejects mechanisms, out-of-range nodes and flat tetrahedra', () => {
    const nodes = [{ position: [0, 0, 0] }, { position: [1, 0, 0] }];
    const s = createStructure({ nodes, elements: [bar] });
    expect(() => solveStatic(s)).toThrow();
    expect(() => stepStructure(s, 0)).toThrow();
    expect(() => createStructure({ nodes, elements: [{ ...bar, nodes: [0, 2] }] })).toThrow();
    expect(() =>
      createStructure({
        nodes: [...nodes, ...nodes],
        elements: [{ type: 'tetra', nodes: [0, 1, 2, 3], young: 1, density: 1, poisson: 0.2 }],
      })
    ).toThrow();
  });
});
describe('smoothed particle hydrodynamics', () => {
  const options = {
    positions: [
      [-0.1, 0, 0],
      [0.1, 0, 0],
    ],
    radius: 1,
    particleMass: 1,
    restDensity: 1,
    stiffness: 5,
    gravity: [0, 0, 0],
  };
  it('recovers the analytic Poly6 density and conserves pair momentum across grid cells', () => {
    const s = createFluid(options);
    expect(s.density[0]).toBeCloseTo((315 / (64 * Math.PI)) * (1 + 0.96 ** 3), 12);
    const initial = s.density[0]!;
    stepFluid(s, 0.01);
    expect(s.velocity[0]).toBeLessThan(0);
    expect(s.velocity[3]! + s.velocity[0]!).toBeCloseTo(0, 14);
    expect(s.density[0]).toBeLessThan(initial);
  });
  it('dissipates shear velocity via viscosity without generating net momentum', () => {
    const s = createFluid({
      ...options,
      restDensity: 100,
      viscosity: 1,
      velocities: [
        [0, 1, 0],
        [0, -1, 0],
      ],
    });
    stepFluid(s, 0.01, 2);
    expect(s.velocity[1]).toBeLessThan(1);
    expect(s.velocity[1]).toBeGreaterThan(0);
    expect(s.velocity[1]! + s.velocity[4]!).toBeCloseTo(0, 14);
    expect(s.velocity[0]).toBe(0);
  });
  it('resolves inelastic wall impacts and checks invalid options', () => {
    const source = {
      ...options,
      positions: [[0, 0.05, 0]],
      velocities: [[0, -1, 0]],
      bounds: { min: [-1, 0, -1], max: [1, 1, 1], restitution: 0.5 },
    };
    const s = createFluid(source);
    stepFluid(s, 0.1);
    expect(s.position[1]).toBe(0);
    expect(s.velocity[1]).toBe(0.5);
    expect(() => stepFluid(s, 0.1, 0)).toThrow();
    expect(s.time).toBe(0.1);
    expect(() => createFluid({ ...source, positions: [[0, -1, 0]] })).toThrow();
    expect(() => createFluid({ ...source, radius: NaN })).toThrow();
  });
  it('loads JSON and YAML with equivalent results and finite state after repeated integration', () => {
    const doc = example('fluid.json');
    const a = loadContinuum(doc);
    const b = loadContinuum(serializeContinuum(JSON.parse(doc), 'yaml'), 'yaml');
    if (a.type !== 'fluid' || b.type !== 'fluid') throw Error();
    for (let i = 0; i < 100; i++) {
      const dt = fluidTimeStep(a);
      stepFluid(a, dt);
      stepFluid(b, dt);
    }
    expect(a.position.every(Number.isFinite)).toBe(true);
    expect(a.position).toEqual(b.position);
    expect(a.velocity).toEqual(b.velocity);
    expect(() => loadContinuum('{"type":"fluid","version":1,"options":{"typo":2}}')).toThrow();
  });
});
it('transfers equal and opposite impulse at an offset, conserving angular momentum', () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
  addCollider(world, body, {
    shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
    density: 1,
    restitution: 0,
  });
  const fluid = createFluid({
    positions: [[0.55, 0.25, 0]],
    velocities: [[-1, 0, 0]],
    radius: 0.2,
    particleMass: 1,
    restDensity: 1000,
    stiffness: 1,
  });
  expect(coupleFluid(world, fluid, 0.1)).toBe(1);
  const vx = getLinearVelocity(world, body)[0]!,
    wz = getAngularVelocity(world, body)[2]!;
  expect(fluid.position[0]).toBeCloseTo(0.6, 8);
  expect(vx + fluid.velocity[0]!).toBeCloseTo(-1, 8);
  expect(wz / 6 - 0.25 * fluid.velocity[0]!).toBeCloseTo(0.25, 8);
  expect(vx - 0.25 * wz).toBeCloseTo(fluid.velocity[0]!, 8);
});

describe('discrete element method', () => {
  it('balances pair force and spin with Coulomb friction', () => {
    const s = createGranular({
      positions: [
        [-0.45, 0, 0],
        [0.45, 0, 0],
      ],
      velocities: [
        [0, 1, 0],
        [0, -1, 0],
      ],
      particleMass: 1,
      radius: 0.5,
      stiffness: 100,
      friction: 0.5,
      gravity: [0, 0, 0],
    });
    stepGranular(s, 0.01);
    expect(s.velocity[0]).toBeCloseTo(-0.1, 12);
    expect(s.velocity[3]).toBeCloseTo(0.1, 12);
    expect(s.velocity[1]).toBeCloseTo(0.95, 12);
    expect(s.velocity[4]).toBeCloseTo(-0.95, 12);
    const angular = (i: number) =>
      s.inertia * s.spin[i + 2]! +
      s.position[i]! * s.velocity[i + 1]! -
      s.position[i + 1]! * s.velocity[i]!;
    expect(angular(0) + angular(3)).toBeCloseTo(-0.9, 12);
  });
  it('balances gravity with the normal spring force from a flat floor', () => {
    const s = createGranular({
      positions: [[0, 0.49, 0]],
      radius: 0.5,
      particleMass: 1,
      gravity: [0, -10, 0],
      stiffness: 1000,
      bounds: { min: [-1, 0, -1], max: [1, 2, 1] },
    });
    stepGranular(s, 0.1, 50);
    expect(s.position[1]).toBeCloseTo(0.49, 12);
  });
});
it('preserves mechanical energy with implicit midpoint and converges quadratically', () => {
  const error = (n: number) => {
    const s = createStructure({ nodes: axial, elements: [bar] });
    s.displacement[3] = 0.01;
    const initial = structureEnergy(s).elastic;
    for (let i = 0; i < n; i++) stepStructure(s, 1 / n, 'implicit-midpoint');
    const { elastic, kinetic } = structureEnergy(s);
    expect((elastic + kinetic) / initial).toBeCloseTo(1, 12);
    return Math.abs(s.displacement[3]! - 0.01 * Math.cos(2));
  };
  expect(error(20) / error(40)).toBeCloseTo(4, 1);
});
it('recreates repeated YAML node settings and simulates the granular fixture', () => {
  const text = serializeContinuum(
    {
      version: 1,
      type: 'structure',
      options: {
        nodes: [
          { position: [0, 0, 0], fixed },
          { position: [1, 0, 0], fixed },
        ],
        elements: [bar],
      },
    },
    'yaml'
  );
  expect(loadContinuum(text, 'yaml').type).toBe('structure');
  const s = loadContinuum(example('grains.yaml'), 'yaml');
  if (s.type !== 'granular') throw Error();
  for (let i = 0; i < 250; i++) stepGranular(s, 0.001, 10);
  expect(s.position[1]).toBeGreaterThan(0.04);
  expect(s.position[1]).toBeLessThan(0.2);
});
