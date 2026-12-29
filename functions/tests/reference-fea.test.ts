import { expect, it } from 'bun:test';
import {
  createFrame,
  solveFrame,
  createStructure,
  createSparseStructure,
  solveStatic,
  solveSparseStatic,
} from '../src/index';
import beam from '../../examples/frame.json';
import measurements from './fixtures/chrono-beam.json';
import measured from './fixtures/chrono-tetra.json';

it('matches the six tip displacement components in six Chrono 10.0.0 static Euler beam solves', () => {
  for (const { n, load, u } of measurements) {
    const nodes = Array.from({ length: n + 1 }, (_, i) => ({
      position: [(2 * i) / n, 0, 0],
      ...(i === 0 ? { fixed: Array<boolean>(6).fill(true) } : {}),
      ...(i === n ? { load } : {}),
    }));
    const elements = Array.from({ length: n }, (_, i) => ({
      ...beam.options.elements[0]!,
      nodes: [i, i + 1],
    }));
    const frame = createFrame({ nodes, elements });
    solveFrame(frame);
    const tip = frame.displacement.slice(-6);
    expect(u).toHaveLength(6);
    for (const [i, measured] of u.entries())
      expect(Math.abs(tip[i]! - measured)).toBeLessThan(1e-13);
  }
});

it('compares both structural solvers with the Chrono two-tetrahedron traction result', () => {
  const nodes = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ].map((position, i) => ({
    position,
    fixed: [i < 3, i < 3, i < 3],
    load: i === 3 ? [2, -3, 5] : i === 4 ? [-1, 4, -2] : [0, 0, 0],
  }));
  const elements = [
    [0, 1, 2, 3],
    [1, 2, 3, 4],
  ].map((nodes) => ({ type: 'tetra' as const, nodes, young: 1e6, density: 1000, poisson: 0.3 }));
  const dense = createStructure({ nodes, elements }),
    sparse = createSparseStructure({ nodes, elements });
  solveStatic(dense);
  const report = solveSparseStatic(sparse);
  expect(report.residual).toBeLessThan(1e-10);
  expect(measured.length).toBe(dense.displacement.length);
  for (const mesh of [dense, sparse])
    for (const [i, x] of measured.entries())
      expect(Math.abs(x - mesh.displacement[i]!)).toBeLessThan(1e-13);
});
