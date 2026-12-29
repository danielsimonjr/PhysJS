import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createFrame,
  frameEnergy,
  frameForces,
  frameModes,
  loadContinuum,
  serializeContinuum,
  solveFrame,
  stepFrame,
  type FrameNode,
} from '../src/continuum';

const fixed = [true, true, true, true, true, true];
const root = { position: [0, 0, 0], fixed };
const beam = {
  nodes: [0, 1],
  up: [0, 1, 0],
  area: 0.005,
  density: 7800,
  young: 2e11,
  shear: 8e10,
  iy: 4e-6,
  iz: 1e-6,
  torsion: 3e-6,
};
const l = 2;
const example = () => {
  const frame = loadContinuum(
    readFileSync(new URL('../../examples/frame.json', import.meta.url), 'utf8')
  );
  if (frame.type !== 'frame') throw Error();
  return frame;
};

describe('three-dimensional frame analysis', () => {
  it('matches cantilever tip deflection, slope, elastic work and local end actions', () => {
    const s = example();
    solveFrame(s);
    const f = -300,
      ei = beam.young * beam.iz;
    expect(s.displacement[7]).toBeCloseTo((f * l ** 3) / (3 * ei), 12);
    expect(s.displacement[11]).toBeCloseTo((f * l ** 2) / (2 * ei), 12);
    expect(s.reaction[1]).toBeCloseTo(-f, 9);
    expect(s.reaction[5]).toBeCloseTo(-f * l, 9);
    const local = frameForces(s)[0]!;
    expect(local[7]).toBeCloseTo(f, 9);
    expect(local[5]).toBeCloseTo(-l * f, 9);
    expect(local[11]).toBeCloseTo(0, 9);
    expect(frameEnergy(s).elastic).toBeCloseTo(0.5 * f * s.displacement[7]!, 12);
  });

  it('transforms both bending axes, extension and twist to world axes', () => {
    // Local x = world Y, local y = world Z, local z = world X.
    const options = {
      nodes: [root, { position: [0, l, 0], load: [100, 200, -300, 0, 400, 0] }],
      elements: [{ ...beam, up: [0, 1, 1] }],
    };
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'frame', options }, 'yaml'),
      'yaml'
    );
    if (s.type !== 'frame') throw Error();
    solveFrame(s);
    expect(s.displacement[6]).toBeCloseTo((100 * l ** 3) / (3 * beam.young * beam.iy), 12);
    expect(s.displacement[7]).toBeCloseTo((200 * l) / (beam.young * beam.area), 12);
    expect(s.displacement[8]).toBeCloseTo((-300 * l ** 3) / (3 * beam.young * beam.iz), 12);
    expect(s.displacement[9]).toBeCloseTo((-300 * l ** 2) / (2 * beam.young * beam.iz), 12);
    expect(s.displacement[10]).toBeCloseTo((400 * l) / (beam.shear * beam.torsion), 12);
    expect(s.displacement[11]).toBeCloseTo((-100 * l ** 2) / (2 * beam.young * beam.iy), 12);
    const local = frameForces(s)[0]!;
    expect(local[6]).toBeCloseTo(200, 9);
    expect(local[7]).toBeCloseTo(-300, 9);
    expect(local[8]).toBeCloseTo(100, 9);
    expect(local[9]).toBeCloseTo(400, 9);
  });

  it('integrates distributed self-weight and a tip mass with the consistent mass matrix', () => {
    const g = -10,
      m = 25;
    const s = createFrame({
      nodes: [root, { position: [l, 0, 0], mass: m }],
      elements: [beam],
      gravity: [0, g, 0],
    });
    solveFrame(s);
    const w = beam.density * beam.area * g;
    const ei = beam.young * beam.iz;
    expect(s.displacement[7]).toBeCloseTo(
      (w * l ** 4) / (8 * ei) + (m * g * l ** 3) / (3 * ei),
      12
    );
    expect(s.reaction[1]).toBeCloseTo(-w * l - m * g, 9);
    expect(s.reaction[5]).toBeCloseTo((-w * l ** 2) / 2 - m * g * l, 9);
    const end = frameForces(s)[0]!;
    expect(end[7]).toBeCloseTo(m * g, 9);
    expect(end[11]).toBeCloseTo(0, 9);
  });

  it('converges to the first cantilever bending frequency under mesh refinement', () => {
    const exact =
      (1.875104068711961 ** 2 * Math.sqrt((beam.young * beam.iz) / (beam.density * beam.area))) /
      (2 * Math.PI * l ** 2);
    const error = (n: number) => {
      const nodes: FrameNode[] = [root];
      for (let i = 1; i <= n; i++) nodes.push({ position: [(l * i) / n, 0, 0] });
      const elements = Array.from({ length: n }, (_, i) => ({ ...beam, nodes: [i, i + 1] }));
      const s = createFrame({ nodes, elements });
      const { frequency, shape } = frameModes(s)[0]!;
      s.velocity.set(shape);
      expect(frameEnergy(s).kinetic).toBeCloseTo(0.5, 8);
      return Math.abs(frequency / exact - 1);
    };
    const one = error(1),
      two = error(2),
      four = error(4);
    expect(two).toBeLessThan(0.2 * one);
    expect(four).toBeLessThan(0.2 * two);
    expect(four).toBeLessThan(4e-5);
  });

  it('conserves energy at midpoint and dissipates it with backward Euler', () => {
    const frame = example();
    solveFrame(frame);
    const initial = frameEnergy(frame).elastic;
    frame.load.fill(0);
    for (let i = 0; i < 100; i++) stepFrame(frame, 0.001);
    const oscillating = frameEnergy(frame);
    expect(frame.time).toBeCloseTo(0.1, 12);
    expect(oscillating.elastic + oscillating.kinetic).toBeCloseTo(initial, 10);
    stepFrame(frame, 0.001, 'backward-euler');
    const damped = frameEnergy(frame);
    expect(damped.elastic + damped.kinetic).toBeLessThan(initial);
  });

  it('recovers a rigid body in free fall and rejects singular static support', () => {
    const nodes = [{ position: root.position }, { position: [l, 0, 0] }];
    const s = createFrame({ nodes, elements: [beam], gravity: [0, -10, 0] });
    expect(() => solveFrame(s)).toThrow();
    stepFrame(s, 0.01);
    expect(s.velocity[1]).toBeCloseTo(-0.1, 10);
    expect(s.velocity[7]).toBeCloseTo(-0.1, 10);
    expect(s.displacement[7]).toBeCloseTo(-0.0005, 10);
    expect(frameEnergy(s).elastic).toBeCloseTo(0, 10);
  });

  it('validates the reference axis, support flags and section properties', () => {
    const nodes = [root, { position: [l, 0, 0] }];
    expect(() => createFrame({ nodes, elements: [{ ...beam, up: [1, 0, 0] }] })).toThrow(/up/);
    expect(() => createFrame({ nodes, elements: [{ ...beam, iy: -1 }] })).toThrow(/iy/);
    expect(() => createFrame({ nodes: [root, root], elements: [beam] })).toThrow(/length/);
    expect(() =>
      createFrame({ nodes: [root, { ...nodes[1]!, fixed: [true] }], elements: [beam] })
    ).toThrow(/fixed/);
    expect(() => stepFrame(example(), 0)).toThrow();
  });
});
