import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  createPlanarBeam,
  createSparsePlanarBeam,
  loadContinuum,
  planarBeamResponse,
  serializeContinuum,
  solvePlanarBeam,
  solveSparsePlanarBeam,
  sparsePlanarBeamResponse,
  SparseSolveError,
  stepAdaptive,
  stepPlanarBeam,
  stepSparsePlanarBeam,
  type PlanarBeamOptions,
  type SparsePlanarBeamSolveResult,
} from '../src/continuum';
import native from './fixtures/chrono-planar-beam.json';

const fixed = [true, true, true];
const section = { young: 1000, area: 1, iz: 0.001, density: 1 };
function cantilever(n: number, tip: number[], shear?: number): PlanarBeamOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0],
      ...(i === 0 && { fixed }),
      ...(i === n && { load: tip }),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      ...section,
      nodes: [i, i + 1],
      ...(shear !== undefined && { shearRigidity: shear }),
    })),
  };
}
function check(r: SparsePlanarBeamSolveResult, free: number) {
  expect(r.linear).toHaveLength(r.iterations);
  expect(r.iterations).toBeGreaterThan(0);
  for (const info of r.linear) {
    expect(info.freeDofs).toBe(free);
    expect(info.nonzeros).toBeGreaterThanOrEqual(free);
    expect(info.factorNonzeros).toBeGreaterThanOrEqual(2 * free);
    expect(info.residual).toBeLessThanOrEqual(info.tolerance);
  }
}
function close(a: Float64Array, b: Float64Array, tolerance = 1e-9) {
  expect(a.length).toBe(b.length);
  expect(Math.hypot(...a.map((x, i) => x - b[i]!))).toBeLessThan(tolerance);
}
const example = (path: string) =>
  readFileSync(new URL('../../examples/' + path, import.meta.url), 'utf8');

describe('sparse corotational planar beams', () => {
  it('assembles off-axis shear, reversed connectivity and geometric stiffness including constrained rows', () => {
    const text = example('sparse-planar-frame.json');
    const s = loadContinuum(text);
    if (s.type !== 'sparse-planar-beam') throw Error();
    const d = createPlanarBeam(JSON.parse(text).options);
    const r = solveSparsePlanarBeam(s, { steps: 4, linear: { ordering: 'COLAMD' } });
    solvePlanarBeam(d, { steps: 4 });
    check(r, 11);
    close(s.displacement, d.displacement);
    close(s.reaction, d.reaction);
    expect(s.displacement[13]).toBe(-0.02);
    const u = s.displacement.slice();
    u[4]! += 0.05;
    const sparse = sparsePlanarBeamResponse(s, u),
      dense = planarBeamResponse(d, u);
    expect(sparse.tangent.format).toBe('csr');
    expect(sparse.tangent.rows).toBe(15);
    expect(sparse.elements).toEqual(dense.elements);
    expect(sparse.elastic).toBe(dense.elastic);
    close(sparse.internal, dense.internal);
    for (const [i, row] of dense.tangent.entries())
      for (const [j, v] of row.entries()) expect(sparse.tangent.get(i, j)).toBeCloseTo(v, 9);
    const direction = Array.from(u, (_, i) => Math.sin(i));
    const h = 1e-6;
    const plus = sparsePlanarBeamResponse(
      s,
      u.map((v, i) => v + h * direction[i]!)
    );
    const minus = sparsePlanarBeamResponse(
      s,
      u.map((v, i) => v - h * direction[i]!)
    );
    const df = plus.internal.map((v, i) => (v - minus.internal[i]!) / (2 * h));
    close(df, Float64Array.from(sparse.tangent.matvec(direction)), 1e-5);
    s.prescribed[13] = d.prescribed[13] = -0.01;
    check(stepSparsePlanarBeam(s, 0.02, { steps: 20 }), 11);
    stepPlanarBeam(d, 0.02, { steps: 20 });
    for (const key of ['displacement', 'reaction', 'velocity'] as const) close(s[key], d[key]);
    expect(s.velocity[13]).toBeCloseTo(0.5, 11);
  });

  it('round-trips version 1 input and follows a changing load path through unloading', () => {
    const options = cantilever(8, [0, 3, 1]);
    for (const format of ['json', 'yaml'] as const) {
      const s = loadContinuum(
        serializeContinuum({ version: 1, type: 'sparse-planar-beam', options }, format),
        format
      );
      if (s.type !== 'sparse-planar-beam') throw Error();
      const d = createPlanarBeam(options);
      for (const target of [
        [0, 3, 1],
        [-1, 2, -0.5],
        [0, 0, 0],
      ]) {
        s.load.set(target, 24);
        d.load.set(target, 24);
        check(solveSparsePlanarBeam(s, { steps: 8, linear: { ordering: 'MMD_AT_PLUS_A' } }), 24);
        solvePlanarBeam(d, { steps: 8 });
        close(s.displacement, d.displacement);
        close(s.reaction, d.reaction);
        expect(s.previousLoad).toEqual(s.load);
      }
      expect(Math.hypot(...s.displacement)).toBeLessThan(1e-8);
    }
  });

  it('integrates very small increments after large bending without losing the inertial residual', () => {
    const s = loadContinuum(example('sparse-planar-beam.yaml'), 'yaml');
    if (s.type !== 'sparse-planar-beam') throw Error();
    const d = createPlanarBeam(cantilever(4, [0, 3, 1]));
    solvePlanarBeam(d, { steps: 8 });
    solveSparsePlanarBeam(s, { steps: 8 });
    s.load.fill(0);
    d.load.fill(0);
    const r = stepAdaptive(s, 0.002, { relativeTolerance: 0.01 });
    stepAdaptive(d, 0.002, { relativeTolerance: 0.01 });
    expect(r.solverFailures).toBe(0);
    expect(r.rejected).toBeGreaterThan(0);
    expect(s.time).toBe(0.002);
    expect(s.displacement.at(-1)).toBeCloseTo(1.5506890582, 8);
    close(s.displacement, d.displacement, 1e-8);
    close(s.velocity, d.velocity, 1e-6);
    expect(s.previousLoad).toEqual(s.load);
  });

  it('recovers an analytical rotary increment below the resolution of an absolute angle', () => {
    // The restrained end has stiffness 4 EI/L = 4 and inertia rho I L/2 = 1.
    // For h = 10⁻⁹, the displacement increment is below one ulp at 1 rad.
    const options = {
      nodes: [
        { position: [0, 0], fixed },
        { position: [1, 0], fixed: [true, true, false] },
      ],
      elements: [{ nodes: [0, 1], area: 1, density: 2, young: 1, iz: 1 }],
    };
    const h = 1e-9;
    for (const s of [createPlanarBeam(options), createSparsePlanarBeam(options)]) {
      s.displacement[5] = 1;
      if (s.type === 'planar-beam') stepPlanarBeam(s, h);
      else stepSparsePlanarBeam(s, h);
      expect(s.displacement[5]).toBe(1);
      expect(Math.abs(s.velocity[5]! + (4 * h) / (1 + 4 * h * h))).toBeLessThan(1e-21);
      expect(s.reaction[2]).toBeCloseTo(2, 12);
    }
  });

  it('retries stages under prescribed motion using both adaptive methods', () => {
    for (const method of ['backward-euler', 'sdirk2'] as const) {
      const opts = cantilever(4, [0, 3, 1]);
      const d = createPlanarBeam(opts),
        s = createSparsePlanarBeam(opts);
      for (const m of [d, s]) m.prescribed.set([0.001, -0.002, 0.01]);
      const controls = { method, relativeTolerance: 0.01 };
      const before = structuredClone(s);
      expect(() => stepAdaptive(s, 0.002, { ...controls, maxAttempts: 1 })).toThrow(
        AdaptiveStepError
      );
      expect(s).toEqual(before);
      stepAdaptive(d, 0.002, controls);
      const r = stepAdaptive(s, 0.002, {
        ...controls,
        newton: { linear: { ordering: 'MMD_AT_PLUS_A' } },
      });
      expect(r.rejected).toBeGreaterThan(0);
      close(s.displacement, d.displacement);
      close(s.velocity, d.velocity, 1e-6);
      close(s.reaction, d.reaction, 1e-6);
      expect(s.velocity[2]).toBeCloseTo(5, 9);
    }
  });

  it('restores every completed increment when the final support motion collapses a chord', () => {
    for (const dynamic of [false, true]) {
      const options = cantilever(1, [0, 0, 0]);
      const s = createSparsePlanarBeam({
        ...options,
        nodes: [
          { position: [0, 0], fixed },
          { position: [1, 0], fixed },
        ],
      });
      s.prescribed[3] = 0.01;
      stepSparsePlanarBeam(s, 0.001);
      s.prescribed[3] = -1;
      const before = structuredClone(s);
      const run = () =>
        dynamic
          ? stepSparsePlanarBeam(s, 0.01, { steps: 4 })
          : solveSparsePlanarBeam(s, { steps: 4 });
      expect(run).toThrow(/Collapsed/);
      expect(s).toEqual(before);
      s.prescribed[3] = 0.02;
      expect(run().linear).toHaveLength(0);
      expect(s.reaction[0]).toBeCloseTo(-20, 7);
    }
  });

  it('rejects singular or inaccurate linear solves and keeps the last converged state', () => {
    const options = cantilever(4, [0, 3, 1]);
    const free = createSparsePlanarBeam({
      ...options,
      nodes: options.nodes.map(({ position }) => ({ position })),
    });
    free.load[12] = 1;
    expect(() => solveSparsePlanarBeam(free)).toThrow(SparseSolveError);
    const s = createSparsePlanarBeam(options);
    stepSparsePlanarBeam(s, 0.001);
    const before = structuredClone(s);
    expect(() =>
      solveSparsePlanarBeam(s, {
        linear: { relativeTolerance: 0, absoluteTolerance: 1e-30, maxRefinements: 0 },
      })
    ).toThrow(SparseSolveError);
    expect(() => stepSparsePlanarBeam(s, 0.01, { maxIterations: 1 })).toThrow(/iteration/);
    expect(() => stepSparsePlanarBeam(s, 0)).toThrow();
    expect(() => stepAdaptive(s, 0.02, { newton: { linear: { maxRefinements: -1 } } })).toThrow(
      /maxRefinements/
    );
    expect(() => sparsePlanarBeamResponse(s, new Float64Array(3))).toThrow(/displacement/);
    expect(s).toEqual(before);
  });

  it('assembles 3072 free coordinates and bends into the exact polygon under a pure moment', () => {
    const n = 1024,
      m = 0.6;
    const options = cantilever(n, [0, 0, m], 400);
    expect(() => createPlanarBeam(options)).toThrow(/512/);
    const s = createSparsePlanarBeam(options);
    const controls = {
      absoluteTolerance: 1e-8,
      linear: { relativeTolerance: 8e-8, absoluteTolerance: 1e-11 },
    };
    const loaded = solveSparsePlanarBeam(s, { steps: 3, ...controls });
    check(loaded, 3 * n);
    const scale = 1 / (2 * n * Math.sin(m / (2 * n)));
    let error = 0;
    for (let i = 0; i <= n; i++) {
      const a = (m * i) / n;
      error = Math.max(
        error,
        Math.hypot(
          s.displacement[i * 3]! + i / n - scale * Math.sin(a),
          s.displacement[i * 3 + 1]! - scale * (1 - Math.cos(a)),
          s.displacement[i * 3 + 2]! - a
        )
      );
    }
    expect(error).toBeLessThan(1e-9);
    const response = sparsePlanarBeamResponse(s);
    expect(response.tangent.nnz).toBeLessThan(30 * n);
    expect(response.elastic).toBeCloseTo(0.5 * m * m, 10);
    expect(s.reaction[2]).toBeCloseTo(-m, 8);
    s.load.fill(0);
    const released = stepSparsePlanarBeam(s, 0.001, controls);
    check(released, 3 * n);
    expect(s.displacement.at(-1)).toBeCloseTo(0.582217744, 7);
    for (const item of [...loaded.linear, ...released.linear]) {
      expect(item.nonzeros).toBeLessThan(30 * n);
      expect(item.factorNonzeros).toBeLessThan(60 * n);
    }
  });
});

describe('Project Chrono 10 independent planar comparisons', () => {
  // Native ChElementBeamEuler. The fixture stores displacements and tip rotations.
  it('checks pure bending and two combined loads on five static meshes', () => {
    for (const { n, load, tip } of native.stat) {
      const s = createSparsePlanarBeam(cantilever(n, load));
      solveSparsePlanarBeam(s, { steps: 8, linear: { relativeTolerance: 1e-8 } });
      const x = s.displacement[3 * n]!,
        y = s.displacement[3 * n + 1]!,
        theta = s.displacement[3 * n + 2]!;
      const pure = load[1] === 0;
      expect(Math.hypot(x - tip[0]!, y - tip[1]!)).toBeLessThan(pure ? 1e-10 : 4.4e-4);
      expect(Math.abs(theta - tip[2]!)).toBeLessThan(pure ? 1e-10 : 5.7e-4);
      expect(s.reaction[2]).toBeCloseTo(-load[2]! - (1 + x) * load[1]! + y * load[0]!, 7);
      if (n === 64 && load[1] === 3) {
        // Extensible elastica boundary value solution, independent of both engines.
        expect(
          Math.hypot(1 + x - 0.5491070467654983, y - 0.724739176328552, theta - 1.5556445690129108)
        ).toBeLessThan(5e-5);
      }
    }
  });
  it('compares axial waves and coupled force and moment transients across four meshes', () => {
    for (const { n, load, tip } of native.dyn) {
      const s = createSparsePlanarBeam(cantilever(n, load));
      stepSparsePlanarBeam(s, 0.02, { steps: 20 });
      const dx = s.displacement[3 * n]! - tip[0]!,
        dy = s.displacement[3 * n + 1]! - tip[1]!,
        dt = s.displacement[3 * n + 2]! - tip[2]!;
      const axial = load[1] === 0;
      expect(Math.hypot(dx, dy)).toBeLessThan(axial ? 1e-14 : 1.45e-3);
      expect(Math.abs(dt)).toBeLessThan(axial ? 1e-14 : 0.0126);
    }
  });
});
