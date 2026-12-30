import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  AdaptiveStepError,
  SparseSolveError,
  tetraVolume,
  createSolid,
  createSparseSolid,
  solidResponse,
  sparseSolidResponse,
  solveSolid,
  solveSparseSolid,
  solidStressAt,
  solidModes,
  sparseSolidModes,
  stepAdaptive,
  stepSparseSolid,
  stepSolid,
  loadContinuum,
  serializeContinuum,
  type SolidCorotation,
  type SolidOptions,
} from '../src/continuum';

function cell(order: 1 | 2) {
  // Quadratic geometry is X=(r(1+0.8s),s,t). det=1+0.8s so V=0.2 m³.
  const nodes = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.5, 0, 0],
    [0.7, 0.5, 0],
    [0, 0.5, 0],
    [0, 0, 0.5],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5],
  ]
    .slice(0, order === 1 ? 4 : 10)
    .map((position, i) => ({ position, fixed: [true, i !== 1, true] }));
  return {
    nodes,
    material: 'corotational',
    elements: [
      {
        type: 'tetra',
        nodes: nodes.map((_, i) => i),
        order,
        density: 3,
        young: 12000,
        poisson: 0.25,
      },
    ],
  } as const;
}

it('recovers rigid half turns and Biot strain, Cauchy stress and energy under repeated stretches', () => {
  for (const order of [1, 2] as const) {
    const model = createSolid(cell(order));
    const axis = [-1, -1, 1],
      shift = [0.6, -0.2, -0.7];
    const V = order === 1 ? 1 / 6 : 0.2;
    for (const e of [
      [0, 0, 0],
      [0.12, -0.03, -0.03],
      [0.06, 0.06, 0.06],
    ]) {
      const u = model.rest.map((x, i) => shift[i % 3]! + x * (axis[i % 3]! * (1 + e[i % 3]!) - 1));
      const r = solidResponse(model, u);
      const trace = e.reduce((a, b) => a + b);
      const energy = V * 4800 * (e.reduce((a, b) => a + b * b, 0) + (trace * trace) / 2);
      expect(r.elastic).toBeCloseTo(energy, 10);
      if (e[0] === 0) expect(Math.hypot(...r.internal)).toBeLessThan(1e-10);
      const result = solidStressAt(model, 0, [0.13, 0.3, 0.07], u),
        local = result.corotational!;
      const J = e.reduce((p, x) => p * (1 + x), 1);
      expect(result.jacobian).toBeCloseTo(J, 12);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const sigma = i === j ? 4800 * (2 * e[i]! + trace) : 0;
          expect(local.rotation[i]![j]).toBeCloseTo(i === j ? axis[i]! : 0, 12);
          expect(local.strain[i]![j]).toBeCloseTo(i === j ? e[i]! : 0, 12);
          expect(local.stress[i]![j]).toBeCloseTo(sigma, 9);
          expect(result.piola[i]![j]).toBeCloseTo(axis[i]! * sigma, 9);
          expect(result.stress[i]![j]).toBeCloseTo(((1 + e[i]!) * sigma) / J, 9);
        }
    }
  }
});

for (const corotation of ['pointwise', 'chrono-10'] as const)
  it(
    'differentiates all rotating-frame forces on curved geometry with ' +
      corotation +
      ' kinematics',
    () => {
      const base = { ...cell(2), corotation };
      const dense = createSolid(base),
        sparse = createSparseSolid(base);
      const x = dense.rest.map((p, i) => p + 0.012 * Math.sin(0.73 * i));
      const v = x.map((p, i) => p - dense.rest[i]!);
      const rotated = x.map(
        (_, i) => x[i - (i % 3) + ((i + 1) % 3)]! + [1, -0.2, 0.4][i % 3]! - dense.rest[i]!
      );
      const a = solidResponse(dense, v);
      const r = solidResponse(dense, rotated);
      const f = solidResponse(dense, rotated, { freezeRotation: true });
      const s = sparseSolidResponse(sparse, rotated);
      expect(r.elements[0]).toEqual(solidStressAt(dense, 0, [0.25, 0.25, 0.25], rotated));
      expect(r.elastic).toBeCloseTo(a.elastic, 11);
      expect(r.internal).toEqual(s.internal);
      expect(r.internal).toEqual(f.internal);
      let skew = 0,
        variation = 0,
        energyMismatch = 0;
      const h = 2e-6;
      for (let i = 0; i < x.length; i++) {
        expect(r.internal[i]).toBeCloseTo(a.internal[i - (i % 3) + ((i + 1) % 3)]!, 9);
        const trial = rotated.slice();
        trial[i]! += h;
        const plus = solidResponse(dense, trial);
        trial[i]! -= 2 * h;
        const minus = solidResponse(dense, trial);
        const derivative = (plus.elastic - minus.elastic) / (2 * h);
        energyMismatch = Math.max(energyMismatch, Math.abs(derivative - r.internal[i]!));
        for (let j = 0; j < x.length; j++) {
          const kij = r.tangent[j]![i]!,
            frozen = f.tangent[j]![i]!;
          expect(kij).toBeCloseTo((plus.internal[j]! - minus.internal[j]!) / (2 * h), 5);
          expect(kij).toBeCloseTo(s.tangent.get(j, i), 10);
          expect(frozen).toBeCloseTo(f.tangent[i]![j]!, 9);
          skew = Math.max(skew, Math.abs(kij - r.tangent[i]![j]!));
          variation = Math.max(variation, Math.abs(kij - frozen));
        }
      }
      expect(variation).toBeGreaterThan(1);
      if (corotation === 'pointwise') {
        expect(energyMismatch).toBeLessThan(1e-6);
        expect(skew).toBeLessThan(1e-9);
      } else {
        expect(energyMismatch).toBeGreaterThan(0.01);
        expect(skew).toBeGreaterThan(1);
        // The native nominal force law uses a different gradient, but
        // deformation diagnostics still refer to the physical geometry.
        const physical = createSolid(cell(2));
        const point = [0.15, 0.3, 0.2];
        const state = solidStressAt(dense, 0, point, v);
        expect(state.deformation).toEqual(solidStressAt(physical, 0, point, v).deformation);
      }
    },
    30000
  );

it('solves a rotated single-axis oscillator and converges to its analytical response', () => {
  const base = cell(1);
  const omega = Math.sqrt(2400 / 0.125),
    period = (2 * Math.PI) / omega;
  const t = period * 0.2;
  for (const create of [createSolid, createSparseSolid]) {
    function run(n: number) {
      const m = create(base);
      // Rotate the unit cell 90 degrees about z. B is free along its new axis.
      m.displacement.set([-1, 1, 0, -1, -1, 0], 3);
      m.load[4] = 60;
      if (m.type === 'solid') solveSolid(m);
      else solveSparseSolid(m);
      expect(m.displacement[4]).toBeCloseTo(1.025, 12);
      const mode = m.type === 'solid' ? solidModes(m)[0]! : sparseSolidModes(m, 1).modes[0]!;
      expect(mode.frequency).toBeCloseTo(1 / period, 10);
      m.load.fill(0);
      // Cap the macro step to verify the order of SDIRK2 via uniform refinement.
      const r = stepAdaptive(m, t, { initialStep: t / n, maxStep: t / n, relativeTolerance: 0.1 });
      expect(r.accepted).toBe(n);
      const err = Math.hypot(
        m.displacement[4]! - 1 - 0.025 * Math.cos(omega * t),
        m.velocity[4]! / omega + 0.025 * Math.sin(omega * t)
      );
      return err;
    }
    const errors = [4, 8, 16].map(run);
    expect(errors[0]! / errors[1]!).toBeGreaterThan(3.9);
    expect(errors[1]! / errors[2]!).toBeGreaterThan(3.97);
    expect(errors[2]!).toBeLessThan(3e-6);
  }
}, 30000);

function example(file: string) {
  return readFileSync(new URL('../../examples/' + file, import.meta.url), 'utf8');
}
it('loads both conventions, releases a loaded curved mesh and rolls back rejected sparse LU increments', () => {
  const base = JSON.parse(example('corotational.json')).options as SolidOptions;
  for (const corotation of ['pointwise', 'chrono-10'] as const) {
    const [source, format] =
      corotation === 'pointwise'
        ? (['corotational.json', 'json'] as const)
        : (['chrono-corotation.yaml', 'yaml'] as const);
    const s = loadContinuum(example(source), format);
    const text = serializeContinuum(
      { version: 1, type: 'solid', options: { ...base, corotation } },
      'yaml'
    );
    const d = loadContinuum(text, 'yaml');
    if (s.type !== 'sparse-solid' || d.type !== 'solid') throw Error();
    const native = corotation === 'chrono-10';
    expect(s.corotation ?? 'pointwise').toBe(corotation);
    expect(s.mass[0]).toBeCloseTo(native ? 0.05 : 0.07847984, 7);
    const options = native ? { linear: { ordering: 'COLAMD' as const } } : {};
    const state = structuredClone(s);
    expect(() => solveSparseSolid(s, { ...options, maxIterations: 1 })).toThrow();
    if (native)
      expect(() => solveSparseSolid(s, { linear: { preconditioner: 'jacobi' } })).toThrow();
    expect(s).toEqual(state);
    const r = solveSparseSolid(s, { steps: 4, ...options });
    expect(r.linear.every((e) => e.converged && (e.factorNonzeros !== undefined) === native)).toBe(
      true
    );
    expect(r.residual).toBeLessThan(1e-8);
    solveSolid(d, { steps: 4 });
    if (native) expect(s.displacement[4]).toBeCloseTo(0.021224208679127846, 9);
    const modes = solidModes(d);
    const solver = sparseSolidModes(s, 2);
    for (const [i, mode] of solver.modes.entries())
      expect(mode.frequency).toBeCloseTo(modes[i]!.frequency, 6);
    for (const m of [d, s]) {
      m.load.fill(0);
      const equilibrated = structuredClone(m);
      expect(() => stepAdaptive(m, 0.005, { relativeTolerance: 1e-8, maxAttempts: 1 })).toThrow();
      expect(m).toEqual(equilibrated);
      const report = stepAdaptive(m, 0.001, { relativeTolerance: 0.001, maxStep: 0.0005 });
      expect(report.reason).toBe('completed');
      expect(report.accepted).toBeGreaterThan(1);
    }
    for (const [i, u] of d.displacement.entries()) {
      expect(s.displacement[i]).toBeCloseTo(u, 8);
      expect(s.velocity[i]).toBeCloseTo(d.velocity[i]!, 7);
      expect(s.reaction[i]).toBeCloseTo(d.reaction[i]!, 6);
    }
    // Initial y acceleration upon releasing the equilibrated tip is −4/mass.
    expect(d.velocity[4]).toBeCloseTo(-0.004 / d.mass[1]!, 2);
  }
}, 60000);

it('rejects inverted elements, incompatible frame and tangent settings, and tracks sub-nanometre motion', () => {
  const mesh = cell(1);
  expect(() => createSolid({ ...mesh, material: 'stvk', corotation: 'chrono-10' })).toThrow(
    /corotation/
  );
  expect(() => createSparseSolid({ ...mesh, corotation: 'unknown' as SolidCorotation })).toThrow(
    /corotation/
  );
  const neo = createSolid({ ...mesh, material: 'neo-hookean' });
  expect(() => solidResponse(neo, undefined, { freezeRotation: true })).toThrow(/freezeRotation/);
  const d = createSolid(mesh),
    s = createSparseSolid(mesh);
  const u = d.displacement.slice();
  u[3] = -1.1;
  expect(() => solidResponse(d, u)).toThrow(/inverted/);
  expect(() => sparseSolidResponse(s, u)).toThrow(/inverted/);
  for (const m of [d, s]) {
    m.displacement.set([-1, 1, 0, -1, -1, 0], 3);
    m.load[4] = 60;
    const h = 1e-8;
    if (m.type === 'solid') stepSolid(m, h);
    else stepSparseSolid(m, h);
    const exact = (60 * h) / (0.125 + 2400 * h * h);
    expect(m.velocity[4]).toBeCloseTo(exact, 15);
  }
});

function straight(thickness = 1) {
  const base = cell(2);
  // Reverse the orientation and place each quadratic edge node at its midpoint.
  const nodes = base.nodes.map(({ position: p }, i) => ({
    position: [i === 5 ? -0.5 : -p[0]!, p[1]!, p[2]! * thickness],
    fixed: Array<boolean>(3).fill([0, 2, 3, 6, 7, 9].includes(i)),
  }));
  return { ...base, nodes, elements: [{ ...base.elements[0], young: 200e9 }] };
}

it('avoids artificial forces under a rigid quarter turn of a thin, stiff quadratic cell', () => {
  for (const thickness of [1, 1e-6])
    for (const corotation of ['pointwise', 'chrono-10'] as const) {
      const mesh = { ...straight(thickness), corotation };
      const d = createSolid(mesh),
        s = createSparseSolid(mesh);
      const turn = d.rest.map((x, i) =>
        i % 3 === 0 ? -d.rest[i + 1]! - x : i % 3 === 1 ? d.rest[i - 1]! - x : 0
      );
      d.displacement.set(turn);
      s.displacement.set(turn);
      const r = solidResponse(d);
      expect(Math.hypot(...r.internal)).toBeLessThan(1e-10);
      expect(r.internal).toEqual(sparseSolidResponse(s).internal);
      expect(solveSolid(d).iterations).toBe(0);
      expect(solveSparseSolid(s).iterations).toBe(0);
    }
});

it('distinguishes a valid curved map from its inverted corner frame and rejects collapses', () => {
  const mesh = straight();
  const point = createSolid(mesh);
  const native = createSparseSolid({ ...mesh, corotation: 'chrono-10' });
  // With u=1−r/2, v=2s+r−1, this mapping has current/reference
  // determinant 4(u²+v²)≥1. Its corner chords have determinant −1.
  const x = Float64Array.from(
    mesh.nodes.flatMap(({ position: p }) => {
      const u = 1 + 0.5 * p[0]!,
        v = 2 * p[1]! - p[0]! - 1;
      return [v * v - u * u - p[0]!, -2 * u * v - p[1]!, 0];
    })
  );
  expect(tetraVolume(native, 0, x)).toBeCloseTo(0.65, 12);
  expect(solidStressAt(point, 0, [0.25, 0.25, 0.25], x).jacobian).toBeCloseTo(3.3125, 12);
  expect(() => sparseSolidResponse(native, x)).toThrow(/Inverted corner frame/);
  expect(() => solidStressAt(native, 0, [0.3, 0.2, 0.4], x)).toThrow(/Inverted corner frame/);
  for (const scale of [1e-11, 1e-13, -1e-11]) {
    const trial = point.rest.map((value, i) => (i % 3 === 0 ? value * (scale - 1) : 0));
    for (const m of [point, native]) {
      const report = () => solidStressAt(m, 0, [0.25, 0.25, 0.25], trial);
      if (scale > 1e-12) expect(report().jacobian).toBeCloseTo(scale, 14);
      else expect(report).toThrow();
    }
  }
});

it('rolls back failed MINRES and LU transient solves from a moving state', () => {
  for (const format of ['json', 'yaml'] as const) {
    const source = format === 'yaml' ? 'chrono-corotation.yaml' : 'corotational.json';
    const s = loadContinuum(example(source), format);
    if (s.type !== 'sparse-solid') throw Error();
    stepSparseSolid(s, 0.0005, { steps: 2 });
    expect(Math.hypot(...s.velocity)).toBeGreaterThan(0);
    const before = structuredClone(s);
    const linear = { relativeTolerance: 1e-30, absoluteTolerance: 0 };
    expect(() => stepSparseSolid(s, 0.001, { steps: 2, linear })).toThrow(SparseSolveError);
    expect(s).toEqual(before);
    try {
      stepAdaptive(s, 0.001, { newton: { linear }, maxAttempts: 2 });
      throw Error('Expected rejected linear solves');
    } catch (err) {
      if (!(err instanceof AdaptiveStepError)) throw err;
      expect(err.report.solverFailures).toBe(2);
      expect(err.report.reason).toBe('attempt-limit');
    }
    expect(s).toEqual(before);
  }
}, 30000);
