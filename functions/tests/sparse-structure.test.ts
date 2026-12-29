import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  createSparseStructure,
  createStructure,
  elementStress,
  loadContinuum,
  serializeContinuum,
  solveSparseStatic,
  solveStatic,
  SparseSolveError,
  stepSparseStructure,
  stepStructure,
  structureEnergy,
  type StructureOptions,
} from '../src/continuum';

const fixed = [true, true, true],
  axial = [false, true, true];
const bar = { type: 'truss', nodes: [0, 1], young: 1000, density: 2, area: 0.1 } as const;
const mixed: StructureOptions = {
  nodes: [
    { position: [0, 0, 0], fixed },
    { position: [1, 0, 0], fixed: axial, mass: 0.15 },
    { position: [0, 1, 0], fixed: [false, false, true] },
    { position: [0.2, -0.1, 1], load: [3, 2, -4] },
    { position: [0, 1, 1], load: [2, 1, 3] },
  ],
  elements: [
    bar,
    { ...bar, nodes: [1, 4] },
    { type: 'tetra', nodes: [0, 1, 2, 3], density: 12, young: 30000, poisson: 0.25 },
    { type: 'tetra', nodes: [4, 1, 3, 2], density: 55, young: 75000, poisson: 0.31 },
  ],
  damping: 0.15,
  gravity: [0, -9.81, 0],
};

function compare(x: Float64Array, y: Float64Array, digits: number) {
  for (const [i, value] of x.entries()) expect(value).toBeCloseTo(y[i]!, digits);
}

describe('sparse linear finite elements', () => {
  it('coalesces contributions, balances a loaded bar and reuses the equilibrium as a warm start', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/sparse.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'sparse-structure') throw Error();
    expect(s.stiffness.format).toBe('csr');
    expect(s.stiffness.nnz).toBe(7);
    expect(s.stiffness.get(3, 3)).toBe(4e8);
    const report = solveSparseStatic(s);
    expect(report).toMatchObject({
      converged: true,
      iterations: 2,
      nonzeros: 4,
      freeDofs: 2,
      rhsNorm: 10000,
    });
    expect(report.residual).toBeLessThanOrEqual(report.tolerance);
    expect(s.displacement[6]).toBeCloseTo(0.0001, 12);
    expect(s.reaction[0]).toBeCloseTo(-10000, 9);
    expect(structureEnergy(s).elastic).toBeCloseTo(0.5, 12);
    expect(solveSparseStatic(s).iterations).toBe(0);
    s.load.fill(0);
    expect(solveSparseStatic(s).rhsNorm).toBe(0);
    expect(s.displacement[6]).toBe(0);
  });

  it('matches every dense matrix entry and solution on a mixed mesh with gravity and shared nodes', () => {
    const dense = createStructure(mixed);
    const s = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-structure', options: mixed })
    );
    if (s.type !== 'sparse-structure') throw Error();
    for (const [i, row] of dense.stiffness.entries())
      for (const [j, value] of row.entries()) expect(s.stiffness.get(i, j)).toBeCloseTo(value, 10);
    expect(s.mass).toEqual(dense.mass);
    solveStatic(dense);
    const report = solveSparseStatic(s, { relativeTolerance: 1e-11 });
    compare(s.displacement, dense.displacement, 10);
    compare(s.reaction, dense.reaction, 7);
    expect(structureEnergy(s).elastic).toBeCloseTo(structureEnergy(dense).elastic, 9);
    const a = elementStress(s)[2]!,
      b = elementStress(dense)[2]!;
    if (a.type !== 'tetra' || b.type !== 'tetra') throw Error();
    expect(a.vonMises).toBeCloseTo(b.vonMises, 6);
    const internal = s.stiffness.matvec(Array.from(s.displacement));
    const residual = Math.hypot(...s.free.map((i) => internal[i]! - s.load[i]!));
    expect(report.residual).toBeCloseTo(residual, 11);
    expect(report.residual).toBeLessThanOrEqual(report.tolerance);
  });

  for (const method of ['backward-euler', 'implicit-midpoint'] as const) {
    it('matches dense ' + method + ' with changing forces and mass damping', () => {
      const dense = createStructure(mixed),
        sparse = createSparseStructure(mixed);
      dense.displacement[14] = sparse.displacement[14] = 0.002;
      dense.velocity[9] = sparse.velocity[9] = 0.1;
      for (let i = 0; i < 30; i++) {
        sparse.load[10] = dense.load[10] = Math.sin(i);
        stepStructure(dense, 0.002, method);
        const report = stepSparseStructure(sparse, 0.002, method, { relativeTolerance: 1e-11 });
        expect(report.residual).toBeLessThanOrEqual(report.tolerance);
      }
      expect(sparse.time).toBeCloseTo(0.06, 12);
      compare(sparse.displacement, dense.displacement, 9);
      compare(sparse.velocity, dense.velocity, 8);
      compare(sparse.reaction, dense.reaction, 6);
      expect(structureEnergy(sparse).kinetic).toBeCloseTo(structureEnergy(dense).kinetic, 8);
    });
  }

  it('passes the affine traction patch test on a 3,072-tetrahedron cube', () => {
    // Six path tetrahedra per cell, all sharing the SW-bottom to NE-top diagonal.
    const n = 8,
      side = n + 1,
      count = side ** 3,
      spacing = 1 / n;
    const index = (x: number, y: number, z: number) => x + side * (y + side * z);
    const nodes = Array.from({ length: count }, (_, i) => {
      const x = i % side,
        y = Math.floor(i / side) % side,
        z = Math.floor(i / side ** 2);
      return {
        position: [x * spacing, y * spacing, z * spacing],
        fixed: x === 0 ? fixed : [false, false, false],
        load: [0, 0, 0],
      };
    });
    const elements = [];
    const offsets = [1, side, side ** 2],
      diagonal = 1 + side + side ** 2;
    for (let y = 0; y < n; y++)
      for (let z = 0; z < n; z++) {
        // Uniform 1 Pa traction on X = 1. Each surface triangle shares its
        // resultant equally between its three corners.
        const start = index(n, y, z),
          end = index(n, y + 1, z + 1);
        for (const i of [start, start + side, end, start, start + side ** 2, end])
          nodes[i]!.load[0]! += spacing ** 2 / 6;
        for (let x = 0; x < n; x++) {
          const a = index(x, y, z);
          for (const i of offsets)
            for (const j of offsets)
              if (i !== j)
                elements.push({
                  type: 'tetra' as const,
                  nodes: [a, a + i, a + i + j, a + diagonal],
                  young: 1000,
                  poisson: 0,
                  density: 2,
                });
        }
      }
    const s = createSparseStructure({ nodes, elements });
    const report = solveSparseStatic(s);
    expect(report.residual).toBeLessThanOrEqual(report.tolerance);
    expect(report.nonzeros).toBeLessThan(40 * report.freeDofs);
    let error = 0,
      reaction = 0;
    for (const [i, node] of nodes.entries()) {
      reaction += s.reaction[3 * i]!;
      error = Math.max(
        error,
        Math.abs(s.displacement[3 * i]! - node.position[0]! * 0.001),
        Math.abs(s.displacement[3 * i + 1]!),
        Math.abs(s.displacement[3 * i + 2]!)
      );
    }
    expect(error).toBeLessThan(1e-10);
    expect(reaction).toBeCloseTo(-1, 8);
    expect(structureEnergy(s).elastic).toBeCloseTo(0.0005, 11);
  });

  it('resolves a connected 1024-element chain beyond the dense mesh limit', () => {
    const count = 1024;
    const options: StructureOptions = {
      nodes: Array.from({ length: count + 1 }, (_, i) => ({
        position: [i, 0, 0],
        fixed: i ? axial : fixed,
        load: [i === count ? 1 : 0, 0, 0],
      })),
      elements: Array.from({ length: count }, (_, i) => ({
        ...bar,
        area: 1,
        young: 65536,
        nodes: [i, i + 1],
      })),
    };
    expect(() => createStructure(options)).toThrow(/512/);
    const s = createSparseStructure(options);
    const report = solveSparseStatic(s);
    expect(s.stiffness.nnz).toBe(3 * count + 1);
    expect(report.nonzeros).toBe(3 * count - 2);
    expect(report.iterations).toBe(count);
    expect(s.displacement[3 * count]).toBeCloseTo(count / 65536, 11);
    expect(s.reaction[0]).toBeCloseTo(-1, 10);
  });

  it('solves 49,152 global degrees of freedom using only sparse entries and one Jacobi-scaled iteration', () => {
    const count = 8192;
    // Parallel bars of widely varying area give a diagonal reduced system.
    const s = createSparseStructure({
      nodes: Array.from({ length: 2 * count }, (_, i) => ({
        position: [i % 2, Math.floor(i / 2), 0],
        fixed: i % 2 ? axial : fixed,
        load: [i % 2, 0, 0],
      })),
      elements: Array.from({ length: count }, (_, i) => ({
        ...bar,
        nodes: [2 * i, 2 * i + 1],
        area: 2 ** (i % 10),
      })),
    });
    expect(s.stiffness.rows).toBe(49152);
    expect(s.stiffness.nnz).toBe(4 * count);
    expect(() => solveSparseStatic(s, { preconditioner: 'none', maxIterations: 1 })).toThrow(
      SparseSolveError
    );
    const report = solveSparseStatic(s, { maxIterations: 1 });
    expect(report.iterations).toBe(1);
    expect(report.nonzeros).toBe(count);
    expect(s.displacement[3]).toBeCloseTo(0.001, 12);
    expect(s.displacement[6 * 9 + 3]).toBeCloseTo(0.001 / 512, 12);
  });

  it('reports convergence failure without publishing partial static or dynamic state', () => {
    const s = createSparseStructure(mixed);
    s.displacement[12] = 0.01;
    s.velocity[13] = 0.2;
    s.reaction[0] = 42;
    const original = structuredClone([s.displacement, s.velocity, s.reaction]);
    for (const attempt of [
      () => solveSparseStatic(s, { maxIterations: 1 }),
      () => stepSparseStructure(s, 0.02, 'implicit-midpoint', { maxIterations: 1 }),
    ]) {
      let failure: unknown;
      try {
        attempt();
      } catch (error) {
        failure = error;
      }
      if (!(failure instanceof SparseSolveError)) throw Error('Expected sparse solver failure');
      expect(failure.report).toMatchObject({
        converged: false,
        iterations: 1,
        reason: 'iteration-limit',
      });
      expect(failure.report.residual).toBeGreaterThan(failure.report.tolerance);
      expect([s.displacement, s.velocity, s.reaction]).toEqual(original);
      expect(s.time).toBe(0);
    }
  });

  it('detects a zero-stiffness axis and still integrates its free motion with mass', () => {
    const s = createSparseStructure({
      nodes: [
        { position: [0, 0, 0], fixed },
        { position: [1, 0, 0], load: [0, 2, 0] },
      ],
      elements: [bar],
    });
    expect(() => solveSparseStatic(s)).toThrow(/non-positive-diagonal/);
    stepSparseStructure(s, 0.01);
    expect(s.velocity[4]).toBeCloseTo(0.2, 12);
    expect(s.displacement[4]).toBeCloseTo(0.002, 12);
    expect(() => solveSparseStatic(s, { relativeTolerance: 1 })).toThrow();
    expect(() => solveSparseStatic(s, { maxIterations: 0 })).toThrow();
    expect(() => stepSparseStructure(s, -1)).toThrow();
  });

  it('detects Krylov breakdown under an unbalanced load on a freely translating bar', () => {
    const s = createSparseStructure({
      nodes: [
        { position: [0, 0, 0], fixed: axial },
        { position: [1, 0, 0], fixed: axial, load: [1, 0, 0] },
      ],
      elements: [bar],
    });
    expect(() => solveSparseStatic(s)).toThrow(/breakdown/);
    expect(s.displacement[3]).toBe(0);
  });

  it('recovers fixed loads when all degrees of freedom are constrained', () => {
    const s = createSparseStructure({
      nodes: [
        { position: [0, 0, 0], fixed },
        { position: [1, 0, 0], fixed, load: [0, 8, 0] },
      ],
      elements: [bar],
    });
    expect(solveSparseStatic(s)).toMatchObject({ iterations: 0, residual: 0, freeDofs: 0 });
    expect(s.reaction[4]).toBe(-8);
  });
});
