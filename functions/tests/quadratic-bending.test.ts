import { expect, it } from 'bun:test';
import {
  createStructure,
  createSparseStructure,
  solveStatic,
  solveSparseStatic,
  structureEnergy,
  elementStress,
  tetraFaceForces,
  tetraStressAt,
  tetraPoint,
  type StructureOptions,
} from '../src/continuum';

const E = 12000,
  curvature = 0.01;

// Unit cube split into n³ sub-cubes, six tetrahedra per cube. Each geometric
// edge shares a single midside node. The x=0 face is clamped.
function cube(n: number, order: 1 | 2): StructureOptions {
  const step = 2 * n + 1,
    dx = 1,
    dy = step,
    dz = step * step;
  const nodes: { position: number[]; fixed: boolean[] }[] = [];
  const ids = new Map<number, number>();
  function node(k: number) {
    const existing = ids.get(k);
    if (existing !== undefined) return existing;
    const x = k % step,
      y = Math.floor(k / step) % step,
      z = Math.floor(k / dz);
    const id = nodes.length;
    ids.set(k, id);
    nodes.push({ position: [x, y, z].map((v) => v / (2 * n)), fixed: [x === 0, x === 0, x === 0] });
    return id;
  }
  const elements = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        const a = 2 * (i * dx + j * dy + k * dz),
          d = a + 2 * (dx + dy + dz);
        for (const p of [dx, dy, dz])
          for (const q of [dx, dy, dz])
            if (p !== q) {
              const b = a + 2 * p,
                c = b + 2 * q;
              const corners = [a, b, c, d];
              const local =
                order === 1
                  ? corners
                  : [
                      ...corners,
                      (a + b) / 2,
                      (b + c) / 2,
                      (c + a) / 2,
                      (a + d) / 2,
                      (b + d) / 2,
                      (c + d) / 2,
                    ];
              elements.push({
                type: 'tetra',
                order,
                nodes: local.map(node),
                young: E,
                poisson: 0,
                density: 1,
              } as const);
            }
      }
  return { nodes, elements };
}

function solve(order: 1 | 2, n: number, sparse: boolean) {
  const input = cube(n, order);
  const model = sparse ? createSparseStructure(input) : createStructure(input);
  // Exact boundary traction on x=1 gives a pure bending moment E κ / 12.
  for (const [i, cell] of model.elements.entries()) {
    if (!cell.nodes.slice(1, 4).every((id) => model.rest[3 * id] === 1)) continue;
    const f = tetraFaceForces(model, i, 0, (p) => [-E * curvature * (p[1]! - 0.5), 0, 0]);
    for (const [a, id] of cell.nodes.entries())
      for (let j = 0; j < 3; j++) model.load[3 * id + j]! += f[3 * a + j]!;
  }
  const report =
    model.type === 'sparse-structure'
      ? solveSparseStatic(model, { relativeTolerance: 1e-10 })
      : solveStatic(model);
  let moment = 0,
    resultant = 0;
  const error = model.displacement.reduce((max, v, i) => {
    const k = i - (i % 3),
      x = model.rest[k]!,
      y = model.rest[k + 1]! - 0.5;
    const exact = i % 3 === 0 ? -curvature * x * y : i % 3 === 1 ? (curvature * x * x) / 2 : 0;
    if (i % 3 === 0) {
      resultant += model.load[i]!;
      moment -= y * model.load[i]!;
    }
    return Math.max(max, Math.abs(v - exact));
  }, 0);
  expect(resultant).toBeCloseTo(0, 10);
  expect(moment).toBeCloseTo((E * curvature) / 12, 10);
  const energy = structureEnergy(model);
  const gap = 1 - energy.elastic / ((E * curvature ** 2) / 24);
  return { model, error, gap, report };
}

it('resolves a pure bending field exactly with quadratic interpolation and converges under linear refinement', () => {
  let previous = Infinity;
  for (const n of [1, 2, 4]) {
    const low = solve(1, n, true);
    expect(low.gap).toBeGreaterThan(0);
    expect(low.gap).toBeLessThan(previous);
    previous = low.gap;
    const { model, error, gap, report } = solve(2, n, true);
    expect(error).toBeLessThan(1e-10);
    expect(Math.abs(gap)).toBeLessThan(1e-9);
    expect(report!.converged).toBe(true);
    if (n === 4) {
      expect(model.mass.length).toBe(729);
      expect(report!.nonzeros).toBeLessThan(100 * report!.freeDofs);
    }
    if (n === 1) {
      const dense = solve(2, n, false);
      expect(dense.error).toBeLessThan(1e-14);
      for (const [i, stress] of elementStress(model).entries()) {
        if (stress.type !== 'tetra') throw Error();
        for (const coord of [
          [0.25, 0.25, 0.25],
          [0.1, 0.2, 0.3],
          [0, 0.5, 0.5],
          [1, 0, 0],
        ]) {
          const sample = tetraPoint(model, i, coord);
          const [x, y] = sample.rest;
          const local = tetraStressAt(model, i, coord);
          expect(local.stress[0]![0]).toBeCloseTo(-E * curvature * (y! - 0.5), 6);
          expect(local.vonMises).toBeCloseTo(Math.abs(local.stress[0]![0]!), 6);
          expect(sample.displacement[1]).toBeCloseTo(0.5 * curvature * x! ** 2, 10);
          if (coord[0] === 0.25) expect(stress).toEqual(local);
        }
      }
    }
  }
}, 60000);
