import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createPeridynamics,
  loadContinuum,
  peridynamicResponse,
  peridynamicTimeStep,
  serializeContinuum,
  stepPeridynamics,
} from '../src/continuum';

const fixed = [true, true, true];
const left = { position: [0, 0, 0], volume: 1 };
const right = { position: [1, 0, 0], volume: 1 };
// With unit nodal volumes, horizon and bond length, this K gives a pair stiffness of 4 N/m.
const options = { nodes: [left, right], horizon: 1, density: 1, bulkModulus: (2 * Math.PI) / 9 };

describe('bond-based peridynamics', () => {
  it('constructs a reference family through the horizon and never rebuilds it in current coordinates', () => {
    const s = createPeridynamics({
      ...options,
      nodes: [left, right, { position: [2, 0, 0], volume: 2 }],
    });
    expect(s.bonds).toHaveLength(2);
    expect(s.micromodulus).toBeCloseTo(4, 12);
    s.position[3] = 1.25;
    s.position[6] = 2.5;
    const response = peridynamicResponse(s);
    expect(response.force[0]).toBeCloseTo(1, 12);
    expect(response.force[3]).toBeCloseTo(1, 12);
    expect(response.force[6]).toBeCloseTo(-2, 12);
    expect(response.elastic).toBeCloseTo(0.375, 12);
    expect(peridynamicTimeStep(s)).toBeCloseTo(0.8 * Math.sqrt(2 / 12), 12);
    // A rigid rotation and translation return both bonds to their natural lengths.
    s.position.set([1, 2, 3, 1, 3, 3, 1, 4, 3]);
    expect(peridynamicResponse(s).elastic).toBe(0);
  });

  it('converges quadratically to a supported harmonic oscillator and recovers reactions', () => {
    const error = (steps: number) => {
      const s = createPeridynamics({ ...options, nodes: [{ ...left, fixed }, right] });
      s.position[3] = 1.1;
      stepPeridynamics(s, 0.5, steps);
      expect(s.time).toBe(0.5);
      expect(s.position[0]).toBe(0);
      expect(s.velocity[0]).toBe(0);
      expect(s.reaction[0]).toBeCloseTo(-4 * (s.position[3]! - 1), 12);
      return Math.abs(s.position[3]! - (1 + 0.1 * Math.cos(1)));
    };
    const coarse = error(10),
      fine = error(20);
    expect(fine / coarse).toBeCloseTo(0.25, 3);
  });

  it('conserves linear and angular momentum with unequal volumes', () => {
    const s = createPeridynamics({
      ...options,
      nodes: [
        { ...left, velocity: [-1, 2, 0] },
        { ...right, volume: 2, velocity: [0, -0.5, 0] },
      ],
    });
    s.position[3] = 1.1;
    const initial = peridynamicResponse(s);
    stepPeridynamics(s, 0.25, 100);
    const { position: x, velocity: v } = s;
    expect(v[0]! + 2 * v[3]!).toBeCloseTo(-1, 12);
    expect(v[1]! + 2 * v[4]!).toBeCloseTo(1, 12);
    const angular = (i: number) => x[i]! * v[i + 1]! - x[i + 1]! * v[i]!;
    expect(angular(0) + 2 * angular(3)).toBeCloseTo(-1.1, 12);
    const final = peridynamicResponse(s);
    expect(final.elastic + final.kinetic).toBeCloseTo(initial.elastic + initial.kinetic, 4);
  });

  it('drives irreversible tensile failure with a constant load and preserves damage after unloading', () => {
    const text = readFileSync(new URL('../../examples/fracture.yaml', import.meta.url), 'utf8');
    const s = loadContinuum(text, 'yaml');
    if (s.type !== 'peridynamics') throw Error();
    stepPeridynamics(s, 0.2, 20);
    expect(s.broken[0]).toBe(0);
    expect(s.reaction[0]).toBeLessThan(0);
    stepPeridynamics(s, 0.2, 20);
    expect(s.broken[0]).toBe(1);
    expect(s.damage).toEqual(Float64Array.of(1, 1));
    expect(s.reaction[0]).toBeCloseTo(0, 12);
    expect(s.fractureWork).toBeGreaterThan(0);
    expect(peridynamicTimeStep(s)).toBe(Infinity);
    const loss = s.fractureWork;
    s.load.fill(0);
    s.velocity.fill(0);
    s.position[3] = 0.9;
    stepPeridynamics(s, 0.1);
    expect(peridynamicResponse(s).elastic).toBe(0);
    expect(s.fractureWork).toBe(loss);
    expect(s.position[3]).toBe(0.9);
  });

  it('converts fracture energy to stretch and resists compression without breaking', () => {
    const gc = (0.1 ** 2 * 9 * options.bulkModulus * options.horizon) / 5;
    const s = createPeridynamics({
      ...options,
      fractureEnergy: gc,
      nodes: [
        { ...left, fixed },
        { ...right, fixed },
      ],
    });
    expect(s.criticalStretch).toBeCloseTo(0.1, 12);
    s.position[3] = 0.75;
    stepPeridynamics(s, 0.01);
    expect(s.broken[0]).toBe(0);
    expect(s.reaction[0]).toBeCloseTo(1, 12);
    s.position[3] = 1.2;
    const before = peridynamicResponse(s);
    expect(s.broken[0]).toBe(0);
    stepPeridynamics(s, 0.01);
    expect(s.broken[0]).toBe(1);
    expect(s.fractureWork).toBeCloseTo(before.elastic, 12);
    expect(s.fractureWork).toBeCloseTo(0.08, 12);
  });

  it('weights damage by lost neighbor volume and loads explicit cracks from JSON', () => {
    const text = serializeContinuum({
      version: 1,
      type: 'peridynamics',
      options: {
        ...options,
        nodes: [left, right, { position: [2, 0, 0], volume: 3 }],
        cracks: [[2, 1]],
      },
    });
    const s = loadContinuum(text);
    if (s.type !== 'peridynamics') throw Error();
    expect(s.damage).toEqual(Float64Array.of(0, 0.75, 1));
    expect(s.fractureWork).toBe(0);
  });

  it('integrates uniform gravity exactly and applies exponential damping to free translation', () => {
    const s = createPeridynamics({ ...options, gravity: [0, -10, 0] });
    stepPeridynamics(s, 0.25);
    expect(s.position[1]).toBeCloseTo(-0.3125, 12);
    expect(s.velocity[4]).toBeCloseTo(-2.5, 12);
    const damped = createPeridynamics({ ...options, damping: 2 });
    damped.velocity[1] = damped.velocity[4] = 1;
    stepPeridynamics(damped, 0.5, 10);
    expect(damped.velocity[1]).toBeCloseTo(Math.exp(-1), 12);
  });

  it('rejects invalid families, incompatible fracture criteria and partial state updates', () => {
    expect(() => createPeridynamics({ ...options, nodes: [left, left] })).toThrow(/Coincident/);
    expect(() => createPeridynamics({ ...options, horizon: 0.9 })).toThrow(/no bonds/);
    expect(() =>
      createPeridynamics({ ...options, criticalStretch: 1, fractureEnergy: 1 })
    ).toThrow();
    expect(() =>
      createPeridynamics({
        ...options,
        cracks: [
          [1, 0],
          [0, 1],
        ],
      })
    ).toThrow(/Duplicate/);
    expect(() =>
      createPeridynamics({ ...options, nodes: [left, { ...right, volume: 0 }] })
    ).toThrow();
    expect(() =>
      createPeridynamics({ ...options, nodes: [left, { ...right, fixed, velocity: [1, 0, 0] }] })
    ).toThrow();
    const s = createPeridynamics(options);
    expect(() => stepPeridynamics(s, 0.1, 0)).toThrow();
    s.velocity[3] = -1;
    expect(() => stepPeridynamics(s, 1)).toThrow(/Collapsed/);
    expect(s.time).toBe(0);
    expect(s.position[3]).toBe(1);
    expect(s.velocity[3]).toBe(-1);
  });
});
