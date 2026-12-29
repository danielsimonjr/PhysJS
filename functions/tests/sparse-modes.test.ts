import { describe, expect, it } from 'bun:test';
import {
  createSparseStructure,
  createStructure,
  sparseStructureModes,
  SparseModeError,
  structureModes,
  type SparseStructure,
  type StructureOptions,
} from '../src/continuum';
import chrono from './fixtures/chrono-modes.json';

const material = { type: 'tetra' as const, density: 1000, young: 1e6, poisson: 0.3 };
function cube(floating = false): StructureOptions {
  const nodes = Array.from({ length: 27 }, (_, i) => ({
    position: [(i % 3) / 2, (Math.floor(i / 3) % 3) / 2, Math.floor(i / 9) / 2],
    fixed: Array<boolean>(3).fill(!floating && i % 3 === 0),
  }));
  const elements = [];
  for (let z = 0; z < 2; z++)
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const a = x + 3 * y + 9 * z;
        for (const i of [1, 3, 9])
          for (const j of [1, 3, 9])
            if (i !== j) elements.push({ ...material, nodes: [a, a + i, a + i + j, a + 13] });
      }
  return { nodes, elements };
}
const pair: StructureOptions = {
  nodes: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ].map((position, i) => ({
    position,
    fixed: [i < 3, i < 3, i < 3],
  })),
  elements: [
    [0, 1, 2, 3],
    [1, 2, 3, 4],
  ].map((nodes) => ({ ...material, nodes })),
};

function chain(n: number, floating = false, young = 1000): StructureOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: [!floating && i === 0, true, true],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      type: 'truss',
      nodes: [i, i + 1],
      young,
      density: 2,
      area: 1,
    })),
  };
}

function verify(s: SparseStructure, { modes, report }: ReturnType<typeof sparseStructureModes>) {
  expect(report.converged).toBe(true);
  expect(report.reason).toBe('converged');
  expect(report.maxSubspace).toBeLessThanOrEqual(3 * report.blockSize);
  const free = new Set(s.free);
  for (const [j, { frequency, shape }] of modes.entries()) {
    expect(frequency).toBeGreaterThanOrEqual(j ? modes[j - 1]!.frequency : 0);
    expect(shape.length).toBe(s.displacement.length);
    expect(shape.every((v, i) => free.has(i) || v === 0)).toBe(true);
    const product = s.stiffness.matvec(Array.from(shape));
    const lambda = (frequency * 2 * Math.PI) ** 2;
    let squared = 0;
    for (const i of s.free) {
      const mass = s.mass[Math.floor(i / 3)]!;
      squared += (product[i]! - lambda * mass * shape[i]!) ** 2 / mass;
    }
    expect(report.residuals[j]).toBeLessThanOrEqual(report.tolerances[j]!);
    // Direct Kφ and scaled A x use different floating-point operations.
    expect(Math.sqrt(squared)).toBeLessThanOrEqual(1.1 * report.tolerances[j]!);
    for (const [k, other] of modes.entries()) {
      const overlap = s.free.reduce(
        (sum, i) => sum + shape[i]! * other.shape[i]! * s.mass[Math.floor(i / 3)]!,
        0
      );
      expect(overlap).toBeCloseTo(j === k ? 1 : 0, 10);
    }
  }
}

describe('sparse vibration modes', () => {
  for (const [name, mesh, reference] of [
    ['tetra', pair, chrono.tetra],
    ['cube', cube(), chrono.cube],
  ] as const) {
    it(
      'matches six frequencies and shapes from the measured Chrono 10 ' + name + ' matrices',
      () => {
        const s = createSparseStructure(mesh);
        const result = sparseStructureModes(s, 6, { relativeTolerance: 1e-9 });
        verify(s, result);
        const dense = structureModes(createStructure(mesh));
        for (const [j, mode] of result.modes.entries()) {
          const target = reference[j]!;
          expect(mode.frequency).toBeCloseTo(target.frequency, 8);
          expect(mode.frequency).toBeCloseTo(dense[j]!.frequency, 9);
          // Modes have arbitrary signs. Compare all free components in the mass inner product.
          const overlap = s.free.reduce(
            (sum, i, k) => sum + target.shape[k]! * s.mass[Math.floor(i / 3)]! * mode.shape[i]!,
            0
          );
          expect(Math.abs(overlap)).toBeCloseTo(1, 10);
        }
      }
    );
  }

  it('finds six rigid motions and a repeated positive pair on a floating tetrahedral mesh', () => {
    const s = createSparseStructure(cube(true));
    const result = sparseStructureModes(s, 8);
    verify(s, result);
    const frequencies = result.modes.map((m) => m.frequency);
    expect(frequencies.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(frequencies[6]).toBeCloseTo(9.736262699, 8);
    expect(frequencies[7]).toBeCloseTo(frequencies[6]!, 8);
  });

  it('resolves the exact three lowest axial modes of a 4096-element chain with a small projected problem', () => {
    const n = 4096;
    const options = chain(n);
    expect(() => createStructure(options)).toThrow(/512/);
    const s = createSparseStructure(options);
    const result = sparseStructureModes(s, 3);
    verify(s, result);
    expect(result.report.nonzeros).toBe(3 * n - 2);
    expect(result.report.maxSubspace).toBeLessThanOrEqual(18);
    expect(result.report.iterations).toBeLessThan(20);
    for (const [j, mode] of result.modes.entries()) {
      const wavenumber = ((2 * j + 1) * Math.PI) / (2 * n);
      const frequency = (n * Math.sqrt(500) * Math.sin(wavenumber / 2)) / Math.PI;
      expect(Math.abs(mode.frequency / frequency - 1)).toBeLessThan(1e-9);
      const sign = Math.sign(mode.shape[3 * n]! * Math.sin(wavenumber * n));
      let difference = 0;
      for (let i = 1; i <= n; i++)
        difference = Math.max(
          difference,
          Math.abs(sign * mode.shape[3 * i]! - Math.sin(wavenumber * i))
        );
      expect(difference).toBeLessThan(1e-6);
    }
  });

  it('regularizes only the preconditioner on a free chain and preserves its exact zero frequency', () => {
    const n = 128,
      s = createSparseStructure(chain(n, true));
    const result = sparseStructureModes(s, 4);
    verify(s, result);
    expect(result.report.shift).toBeGreaterThan(0);
    expect(result.modes[0]!.frequency).toBe(0);
    for (let i = 1; i < 4; i++)
      expect(result.modes[i]!.frequency).toBeCloseTo(
        (n * Math.sqrt(500) * Math.sin((i * Math.PI) / (2 * n))) / Math.PI,
        9
      );
  });

  it('agrees with the dense solver on a mixed mesh for each preconditioner and nonuniform point masses', () => {
    const model = cube();
    const mesh: StructureOptions = {
      ...model,
      nodes: model.nodes.map((n, i) => ({ ...n, mass: i % 5 })),
      elements: [
        ...model.elements,
        { type: 'truss', nodes: [0, 26], young: 5e6, density: 800, area: 0.1 },
      ],
    };
    const dense = structureModes(createStructure(mesh));
    const s = createSparseStructure(mesh);
    for (const preconditioner of ['none', 'jacobi', 'ic0'] as const) {
      const result = sparseStructureModes(s, 4, { preconditioner, blockSize: 5 });
      verify(s, result);
      for (const [i, m] of result.modes.entries())
        expect(m.frequency).toBeCloseTo(dense[i]!.frequency, 9);
    }
  });

  it('supports one free axis, zero stiffness modes and extreme unit scales', () => {
    const zero = createSparseStructure({
      ...chain(1),
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [1, 0, 0], fixed: [true, false, false] },
      ],
    });
    const result = sparseStructureModes(zero, 2);
    verify(zero, result);
    expect(result.modes.map((m) => m.frequency)).toEqual([0, 0]);
    for (const young of [1e-180, 1000, 1e180]) {
      const { modes } = sparseStructureModes(createSparseStructure(chain(1, false, young)), 1);
      expect((modes[0]!.frequency * 2 * Math.PI) / Math.sqrt(young)).toBeCloseTo(1, 12);
    }
  });

  it('reports iteration limits, validates options and leaves the complete structural state untouched', () => {
    const s = createSparseStructure(chain(32));
    s.load[96] = 200;
    s.velocity[12] = 0.001;
    s.displacement[3] = -0.005;
    s.time = 2;
    const before = structuredClone({ ...s, stiffness: s.stiffness.data });
    let error: unknown;
    try {
      sparseStructureModes(s, 2, { maxIterations: 1 });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(SparseModeError);
    if (!(error instanceof SparseModeError)) throw Error();
    expect(error.report).toMatchObject({
      converged: false,
      reason: 'iteration-limit',
      iterations: 1,
      freeDofs: 32,
    });
    expect(error.report.residuals.some((v, i) => v > error.report.tolerances[i]!)).toBe(true);
    for (const count of [0, 1.5, 33]) expect(() => sparseStructureModes(s, count)).toThrow();
    for (const options of [
      { blockSize: 1 },
      { blockSize: 33 },
      { maxIterations: 0 },
      { relativeTolerance: 1 },
      { absoluteTolerance: -1 },
      { relativeTolerance: 0, absoluteTolerance: 0 },
    ])
      expect(() => sparseStructureModes(s, 2, options)).toThrow();
    const result = sparseStructureModes(s, 2);
    expect(sparseStructureModes(s, 2)).toEqual(result);
    expect({ ...s, stiffness: s.stiffness.data }).toEqual(before);
  });
});
