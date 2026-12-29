import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSolid,
  createSparseSolid,
  loadContinuum,
  serializeContinuum,
  solidModes,
  solidResponse,
  solveSolid,
  stepSolid,
  stepAdaptive,
  sparseSolidModes,
  sparseSolidResponse,
  solveSparseSolid,
  stepSparseSolid,
  SparseSolveError,
  AdaptiveStepError,
  type SolidOptions,
  type SparseSolidSolveResult,
} from '../src/continuum';

const fixed = [true, true, true];
const mixed: SolidOptions = {
  nodes: [
    { position: [0, 0, 0], fixed },
    { position: [1, 0, 0], fixed },
    { position: [0, 1, 0], fixed },
    { position: [0, 0, 1], load: [10, -15, 25] },
    { position: [1, 1, 1], mass: 1, load: [-5, 20, -10] },
  ],
  elements: [
    { type: 'tetra', nodes: [0, 1, 2, 3], density: 24, young: 6000, poisson: 0.25 },
    { type: 'tetra', nodes: [1, 2, 3, 4], density: 18, young: 9000, poisson: 0.31 },
    { type: 'truss', nodes: [3, 4], density: 12, young: 5000, area: 0.05 },
  ],
  damping: 0.3,
};
function compare(a: Float64Array, b: Float64Array, digits = 9) {
  expect(a.length).toBe(b.length);
  for (const [k, v] of a.entries()) expect(v).toBeCloseTo(b[k]!, digits);
}

function check(report: SparseSolidSolveResult, n: number) {
  expect(report.linear).toHaveLength(report.iterations);
  expect(report.iterations).toBeGreaterThan(0);
  for (const r of report.linear) {
    expect(r.converged).toBe(true);
    expect(r.nonzeros).toBeLessThanOrEqual(n * n);
    expect(r.residual).toBeLessThanOrEqual(r.tolerance);
    expect(r.freeDofs).toBe(n);
  }
}

for (const material of ['neo-hookean', 'stvk'] as const) {
  describe(material + ' sparse Newton tangent', () => {
    it('matches dense forces, stresses and every tangent entry on a deformed mixed mesh', () => {
      const options = { ...mixed, material };
      const dense = createSolid(options),
        s = createSparseSolid(options);
      const u = s.displacement.slice();
      u.set([0.09, -0.06, 0.14, -0.03, 0.12, -0.07], 9);
      const a = solidResponse(dense, u),
        b = sparseSolidResponse(s, u);
      expect(a.elastic).toBe(b.elastic);
      expect(a.elements).toEqual(b.elements);
      expect(a.internal).toEqual(b.internal);
      expect(b.tangent.format).toBe('csr');
      for (const [i, row] of a.tangent.entries()) {
        for (const [j, value] of row.entries()) expect(b.tangent.get(i, j)).toBeCloseTo(value, 10);
      }
      const direction = Array.from(u, (_, i) => Math.sin(i + 0.2));
      const h = 1e-6;
      const left = sparseSolidResponse(
        s,
        u.map((v, i) => v - h * direction[i]!)
      );
      const right = sparseSolidResponse(
        s,
        u.map((v, i) => v + h * direction[i]!)
      );
      const product = b.tangent.matvec(direction);
      for (const [i, v] of product.entries())
        expect(v).toBeCloseTo((right.internal[i]! - left.internal[i]!) / (2 * h), 5);
      expect(s.displacement.every((x) => x === 0)).toBe(true);
    });

    it('matches dense static, prestressed modal and damped transient solutions with restrained offsets', () => {
      const options = { ...mixed, material };
      const dense = createSolid(options);
      const s = loadContinuum(serializeContinuum({ version: 1, type: 'sparse-solid', options }));
      if (s.type !== 'sparse-solid') throw Error();
      dense.displacement[1] = s.displacement[1] = 0.012;
      solveSolid(dense, { steps: 3 });
      check(solveSparseSolid(s, { steps: 3 }), s.free.length);
      compare(s.displacement, dense.displacement);
      compare(s.reaction, dense.reaction, 7);
      const denseModes = solidModes(dense);
      const result = sparseSolidModes(s, s.free.length);
      for (const [i, m] of result.modes.entries())
        expect(m.frequency).toBeCloseTo(denseModes[i]!.frequency, 8);
      dense.load.fill(0);
      s.load.fill(0);
      for (let i = 0; i < 3; i++) {
        stepSolid(dense, 0.02, { steps: 2 });
        check(
          stepSparseSolid(s, 0.02, { steps: 2, linear: { preconditioner: 'none' } }),
          s.free.length
        );
        expect(s.time).toBe(dense.time);
        compare(s.displacement, dense.displacement);
        compare(s.velocity, dense.velocity, 8);
        compare(s.reaction, dense.reaction, 7);
      }
    });
  });
}

describe('sparse nonlinear solves', () => {
  it('loads the YAML example and reports the actual MINRES workload', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/sparse-solid.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'sparse-solid') throw Error();
    const reference = createSolid(mixed);
    solveSolid(reference);
    check(solveSparseSolid(s), 6);
    compare(s.displacement, reference.displacement);
    const e = sparseSolidResponse(s).elements[0]!;
    if (e.type !== 'tetra') throw Error();
    expect(e.jacobian).toBeCloseTo(1 + s.displacement[11]!, 10);
  });

  it('backtracks after inversion and reproduces the independently integrated damped tetrahedron', () => {
    const text = readFileSync(
      new URL('../../examples/adaptive-solid.yaml', import.meta.url),
      'utf8'
    );
    const dense = loadContinuum(text, 'yaml'),
      s = loadContinuum(text.replace('type: solid', 'type: sparse-solid'), 'yaml');
    if (s.type !== 'sparse-solid' || dense.type !== 'solid') throw Error();
    const report = solveSparseSolid(s);
    expect(report.backtracks).toBeGreaterThan(0);
    const J = 1 + s.displacement[3]!;
    expect(400 * (J + (Math.log(J) - 1) / J)).toBeCloseTo(-1500, 6);
    s.displacement.fill(0);
    const options = { relativeTolerance: 1e-5, newton: { maxIterations: 3 } };
    stepAdaptive(dense, 0.035, options);
    const adaptive = stepAdaptive(s, 0.035, {
      ...options,
      newton: { ...options.newton, linear: { relativeTolerance: 1e-10 } },
    });
    expect(adaptive.solverFailures).toBeGreaterThan(0);
    compare(s.displacement, dense.displacement);
    compare(s.velocity, dense.velocity, 8);
    // DOP853 and Radau reference in docs/design/CONTINUUM.md
    expect(Math.abs(s.displacement[3]! + 0.682099916324)).toBeLessThan(6e-5);
    expect(Math.abs(s.velocity[3]! + 25.3460706296)).toBeLessThan(0.002);
  });

  it('solves an indefinite geometric tangent and retries a singular effective tangent at a shorter interval', () => {
    const options: SolidOptions = {
      nodes: [
        { position: [0, 0, 0], fixed },
        { position: [1, 0, 0], fixed: [true, false, true], load: [0, 0.01, 0] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], young: 4, area: 1, density: 2 }],
    };
    const s = createSparseSolid(options),
      dense = createSolid(options);
    s.displacement[3] = dense.displacement[3] = -0.5;
    expect(sparseSolidResponse(s).tangent.get(4, 4)).toBe(-4);
    solveSolid(dense);
    solveSparseSolid(s);
    compare(s.displacement, dense.displacement);
    expect(s.displacement[4]).toBeLessThan(0);
    s.displacement[4] = 0;
    // The 1 kg inertia cancels the negative transverse stiffness at dt = 0.5 s.
    const before = structuredClone(s);
    expect(() => stepSparseSolid(s, 0.5)).toThrow(SparseSolveError);
    expect(s).toEqual(before);
    const report = stepAdaptive(s, 0.5, { method: 'backward-euler', relativeTolerance: 0.01 });
    expect(report.solverFailures).toBeGreaterThan(0);
    expect(s.displacement[4]).toBeGreaterThan(0);
  });

  it('preserves the whole state on linear and outer nonlinear failures and validates options even at rest', () => {
    const s = createSparseSolid(mixed);
    s.time = 2;
    s.reaction[0] = 5;
    s.velocity[11] = 0.03;
    const saved = structuredClone(s);
    for (const dynamic of [false, true]) {
      const options = { linear: { maxIterations: 1, relativeTolerance: 1e-12 } };
      let failure: unknown;
      try {
        if (dynamic) stepSparseSolid(s, 0.1, options);
        else solveSparseSolid(s, options);
      } catch (cause) {
        failure = cause;
      }
      if (!(failure instanceof SparseSolveError)) throw Error('Expected a linear error');
      expect(failure.report.reason).toBe('iteration-limit');
      expect(failure.report.residual).toBeGreaterThan(failure.report.tolerance);
      expect(s).toEqual(saved);
    }
    expect(() => solveSparseSolid(s, { maxIterations: 1 })).toThrow(/Newton/);
    expect(() =>
      stepAdaptive(s, 0.1, { minStep: 0.1, newton: { linear: { maxIterations: 1 } } })
    ).toThrow(AdaptiveStepError);
    expect(s).toEqual(saved);
    s.load.fill(0);
    expect(() => solveSparseSolid(s, { linear: { maxIterations: 0 } })).toThrow(/maxIterations/);
    expect(() => stepSparseSolid(s, 0)).toThrow();
    expect(() => sparseSolidResponse(s, new Float64Array(3))).toThrow();
    expect(solveSparseSolid(s).linear).toHaveLength(0);
  });
});

// Six tetrahedra per voxel. Integrate uniform nominal tractions on the three
// positive faces. The other faces are rollers normal to their own planes.
function hydrostatic(n: number): { mesh: SolidOptions; pressure: number } {
  const d = n + 1,
    offsets = [1, d, d * d];
  const nodes = Array.from({ length: d ** 3 }, (_, i) => {
    const q = [i % d, Math.floor(i / d) % d, Math.floor(i / (d * d))];
    return { position: q.map((v) => v / n), fixed: q.map((v) => v === 0), load: [0, 0, 0] };
  });
  const elements = [];
  const stretch = 1.1;
  const pressure = 2400 * (stretch - 1 / stretch + (3 * Math.log(stretch)) / stretch);
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = x + y * d + z * d * d;
        for (const i of offsets)
          for (const j of offsets)
            if (i !== j) {
              const ids = [a, a + i, a + i + j, a + 1 + d + d * d];
              elements.push({
                type: 'tetra' as const,
                nodes: ids,
                density: 1000,
                poisson: 0.25,
                young: 6000,
              });
              const axis = offsets.indexOf(i);
              if ([x, y, z][axis] === n - 1)
                for (const node of ids.slice(1)) nodes[node]!.load[axis]! += pressure / (6 * n * n);
            }
      }
  return { mesh: { nodes, elements }, pressure };
}
it('recovers 10% finite stretch and support reactions on 3072 tetrahedra beyond the dense limit', () => {
  const { mesh, pressure } = hydrostatic(8);
  expect(() => createSolid(mesh)).toThrow(/512/);
  const s = createSparseSolid(mesh);
  expect(s.elements).toHaveLength(3072);
  const report = solveSparseSolid(s);
  check(report, 1944);
  for (const r of report.linear) expect(r.nonzeros).toBeLessThan(40 * r.freeDofs);
  const reactions = [0, 0, 0];
  let error = 0;
  for (const [i, u] of s.displacement.entries()) {
    error = Math.max(error, Math.abs(u - 0.1 * s.rest[i]!));
    reactions[i % 3]! += s.reaction[i]!;
  }
  expect(error).toBeLessThan(1e-10);
  for (const r of reactions) expect(r).toBeCloseTo(-pressure, 6);
  const { tangent, elements } = sparseSolidResponse(s);
  expect(tangent.nnz).toBeLessThan(45 * s.rest.length);
  for (const e of elements) if (e.type === 'tetra') expect(e.jacobian).toBeCloseTo(1.1 ** 3, 9);
}, 45000);
