import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  structureModes,
  sparseStructureModes,
  structureEnergy,
  stepStructure,
  stepSparseStructure,
  createSolid,
  createSparseSolid,
  solidModes,
  sparseSolidModes,
  stepSolid,
  stepSparseSolid,
  stepAdaptive,
  createPlastic,
  createSparsePlastic,
  stepPlastic,
  stepSparsePlastic,
  createFinitePlastic,
  createSparseFinitePlastic,
  stepFinitePlastic,
  stepSparseFinitePlastic,
  finitePlasticResponse,
  sparseFinitePlasticResponse,
  loadContinuum,
  serializeContinuum,
  SparseSolveError,
  AdaptiveStepError,
  type StructureOptions,
  type SparseStructure,
  type StructuralMode,
} from '../src/continuum';

const parent = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0, 0],
  [0.5, 0.5, 0],
  [0, 0.5, 0],
  [0, 0, 0.5],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5],
] as const;
const material = { type: 'tetra', density: 6, young: 1000, poisson: 0.25 } as const;
const linear = { ...material, nodes: [0, 1, 2, 3] };
const quad = { ...material, nodes: parent.map((_, i) => i), order: 2 } as const;
const massModel = 'consistent' as const;
function quadratic(free = false, sign = 1): StructureOptions {
  return {
    massModel,
    nodes: parent.map(([x, y, z], i) => ({
      position: [sign * x * (1 + 0.2 * x), y * (1 + 0.3 * y), z * (1 + 0.4 * z)],
      fixed: Array<boolean>(3).fill(!free && i < 4),
    })),
    elements: [quad],
  };
}

it('assembles linear simplex moments, point masses and gravity without cross-axis mixing', () => {
  const nodes = parent.slice(0, 4).map((position, i) => ({ position, mass: i === 2 ? 0.25 : 0 }));
  const truss = { type: 'truss', density: 3, young: 1200, area: 0.5, nodes: [0, 1] } as const;
  const input = { massModel, nodes, elements: [linear, truss], gravity: [2, -3, 1] };
  for (const m of [createStructure(input), createSparseStructure(input)]) {
    const M = m.massMatrix!;
    expect(M.rows).toBe(12);
    expect(M.format).toBe('csr');
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const a = Math.floor(i / 3),
          b = Math.floor(j / 3);
        const volume = a === b ? 0.1 : 0.05;
        const bar = a < 2 && b < 2 ? (a === b ? 0.5 : 0.25) : 0;
        const point = a === 2 && b === 2 ? 0.25 : 0;
        expect(M.get(i, j)).toBeCloseTo(i % 3 === j % 3 ? volume + bar + point : 0, 14);
      }
    for (const [i, f] of m.load.entries())
      expect(f).toBeCloseTo(input.gravity[i % 3]! * m.mass[Math.floor(i / 3)]!, 13);
    m.velocity[0] = 1;
    m.velocity[3] = -1;
    expect(structureEnergy(m).kinetic).toBeCloseTo(0.3, 14);
  }
  const fallback = { nodes, elements: [linear, truss] };
  expect(createStructure(fallback).massMatrix).toBeUndefined();
  expect(createStructure(fallback)).toEqual(createStructure({ ...fallback, massModel: 'lumped' }));
});

it('integrates a degree-seven kinetic energy exactly on curved cells of both orientations', () => {
  // v_x = r², det J = ±(1+.4r)(1+.6s)(1+.8t). Integrate each monomial over the unit simplex.
  const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
  let exact = 0;
  for (const i of [0, 1])
    for (const j of [0, 1])
      for (const k of [0, 1])
        exact += (3 * 0.4 ** i * 0.6 ** j * 0.8 ** k * factorial(4 + i)) / factorial(7 + i + j + k);
  for (const sign of [1, -1])
    for (const m of [
      createStructure(quadratic(true, sign)),
      createSparseStructure(quadratic(true, sign)),
    ]) {
      for (const [i, [r]] of parent.entries()) m.velocity[3 * i] = r * r;
      expect(structureEnergy(m).kinetic).toBeCloseTo(exact, 14);
      m.velocity.fill(1);
      expect(structureEnergy(m).kinetic).toBeCloseTo(9 * m.elements[0]!.volume, 13);
      for (const { row, col, value } of m.massMatrix!.entries())
        expect(value).toBe(m.massMatrix!.get(col, row));
    }
});

it('integrates signed gravity loads and recovers constant free acceleration at all ten nodes', () => {
  const opts = {
    massModel,
    nodes: parent.map((position) => ({ position })),
    elements: [quad],
    gravity: [0, -10, 0],
  };
  const dt = 0.002;
  for (const m of [
    createStructure(opts),
    createSparseStructure(opts),
    createSolid(opts),
    createSparseSolid(opts),
  ]) {
    for (let i = 0; i < 10; i++) expect(m.load[3 * i + 1]).toBeCloseTo(i < 4 ? 0.5 : -2, 13);
    switch (m.type) {
      case 'structure':
        stepStructure(m, dt);
        break;
      case 'sparse-structure':
        stepSparseStructure(m, dt);
        break;
      case 'solid':
        stepSolid(m, dt);
        break;
      case 'sparse-solid':
        stepSparseSolid(m, dt);
        break;
    }
    for (const [i, v] of m.velocity.entries()) expect(v).toBeCloseTo(i % 3 === 1 ? -10 * dt : 0, 9);
  }
});

function verifyModes(s: SparseStructure, modes: StructuralMode[], tolerances: readonly number[]) {
  const M = s.massMatrix!;
  for (const [k, { shape, frequency }] of modes.entries()) {
    const inertia = M.matvec(Array.from(shape));
    const restoring = s.stiffness.matvec(Array.from(shape));
    const residual = s.free.reduce(
      (sum, i) =>
        sum + (restoring[i]! - (2 * Math.PI * frequency) ** 2 * inertia[i]!) ** 2 / M.get(i, i),
      0
    );
    expect(Math.sqrt(residual)).toBeLessThan(1.2 * tolerances[k]!);
    for (const [j, m] of modes.entries()) {
      const overlap = m.shape.reduce((sum, x, i) => sum + x * inertia[i]!, 0);
      expect(overlap).toBeCloseTo(j === k ? 1 : 0, 10);
    }
  }
}

it('resolves rigid motions and elastic vibration with the full kinetic inner product', () => {
  for (const free of [true, false]) {
    const options = quadratic(free);
    const d = createStructure(options),
      s = createSparseStructure(options);
    const dense = structureModes(d);
    const n = free ? 9 : 5;
    const { modes, report } = sparseStructureModes(s, n);
    expect(modes.filter((m) => m.frequency === 0)).toHaveLength(free ? 6 : 0);
    for (const [i, m] of modes.entries()) expect(m.frequency).toBeCloseTo(dense[i]!.frequency, 7);
    verifyModes(s, modes, report.tolerances);
    verifyModes(s, dense.slice(0, n), report.tolerances);
    if (free) continue;
    const a = createSolid(options),
      b = createSparseSolid(options);
    a.displacement[12] = b.displacement[12] = 0.02;
    const prestress = solidModes(a),
      low = sparseSolidModes(b, n);
    for (const [i, m] of low.modes.entries())
      expect(m.frequency).toBeCloseTo(prestress[i]!.frequency, 7);
    expect(Math.abs(prestress[0]!.frequency - dense[0]!.frequency)).toBeGreaterThan(0.001);
  }
});

function chain(n: number): StructureOptions {
  return {
    massModel,
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: [i === 0, true, true],
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      type: 'truss',
      nodes: [i, i + 1],
      young: 1000,
      density: 2,
      area: 0.5,
    })),
  };
}
it('matches the analytical finite-element spectrum of a 640-member bar without a dense reduction', () => {
  const n = 640;
  const s = createSparseStructure(chain(n));
  const { modes, report } = sparseStructureModes(s, 5);
  expect(s.massMatrix!.nnz).toBe(3 * (3 * n + 1));
  expect(report.maxSubspace).toBeLessThanOrEqual(24);
  for (const [i, { frequency }] of modes.entries()) {
    const t = ((i + 0.5) * Math.PI) / n;
    const square = (6 * 500 * n * n * (1 - Math.cos(t))) / (2 + Math.cos(t));
    expect(frequency).toBeCloseTo(Math.sqrt(square) / (2 * Math.PI), 7);
  }
  verifyModes(s, modes, report.tolerances);
}, 20000);

for (const method of ['backward-euler', 'implicit-midpoint'] as const) {
  it(
    'balances stiffness, inertia and damping on the support at ' + method + ' evaluation time',
    () => {
      const opts = { ...chain(1), damping: 2 };
      for (const m of [createStructure(opts), createSparseStructure(opts)]) {
        const dt = 0.01,
          h = method === 'backward-euler' ? dt : dt / 2;
        const initial = 0.02,
          v = 0.35,
          load = 2;
        m.displacement[3] = initial;
        m.velocity[3] = v;
        m.load[3] = load;
        if (m.type === 'structure') stepStructure(m, dt, method);
        else stepSparseStructure(m, dt, method);
        const stage = (v / 3 + h * (load - 500 * initial)) / ((1 + 2 * h) / 3 + 500 * h * h);
        const acceleration = (stage - v) / h;
        expect(m.displacement[3]).toBeCloseTo(initial + dt * stage, 14);
        expect(m.velocity[3]).toBeCloseTo(v + dt * acceleration, 14);
        expect(m.reaction[0]).toBeCloseTo(
          (acceleration + 2 * stage) / 6 - 500 * (initial + h * stage),
          12
        );
      }
    }
  );
}

it('includes prescribed support motion in both the free and fixed dynamic equations', () => {
  const step = 0.01,
    ds = 0.003,
    v0 = 0.15,
    v1 = 0.01,
    damping = 0.5;
  const input = {
    massModel,
    damping,
    nodes: parent.slice(0, 4).map((position, i) => ({ position, fixed: [i !== 1, true, true] })),
    elements: [{ ...linear, yieldStress: 40 }],
  };
  for (const model of [createPlastic(input), createSparsePlastic(input)]) {
    model.prescribed[0] = ds;
    model.load[3] = 0.3;
    model.velocity[0] = v0;
    model.velocity[3] = v1;
    if (model.type === 'plastic') stepPlastic(model, step);
    else stepSparsePlastic(model, step);
    const c = (1 / step + damping) / step;
    const a0 = c * ds - v0 / step;
    const x = (0.3 + 200 * ds - 0.05 * a0 + (0.1 * v1) / step) / (0.1 * c + 200);
    const a1 = c * x - v1 / step;
    expect(model.displacement[3]).toBeCloseTo(x, 14);
    expect(model.reaction[0]).toBeCloseTo(0.1 * a0 + 0.05 * a1 + (2000 / 6) * ds - 200 * x, 12);
  }
});

it('retains every support reaction in a nonsymmetric transient plastic step', () => {
  const input = {
    massModel,
    damping: 0.5,
    forceVolume: 'current',
    nodes: parent.map(([x, y, z], i) => ({
      position: [x * (1 + 0.2 * y), y, z],
      fixed: [i !== 4, i !== 4, i !== 4],
    })),
    elements: [
      {
        ...quad,
        density: 1,
        yieldStress: 40,
        hardening: 100,
        druckerPrager: { frictionAngle: 0.5, dilationAngle: 0.2 },
      },
    ],
  } as const;
  const dense = createFinitePlastic(input),
    sparse = createSparseFinitePlastic(input);
  const dt = 0.02;
  for (const m of [dense, sparse]) {
    m.prescribed[1] = 0.002;
    m.load[13] = -9;
    m.velocity[0] = 0.2;
    m.velocity[14] = 0.1;
    const previous = m.velocity.slice();
    if (m.type === 'finite-plastic') stepFinitePlastic(m, dt);
    else stepSparseFinitePlastic(m, dt);
    const result =
      m.type === 'finite-plastic' ? finitePlasticResponse(m) : sparseFinitePlasticResponse(m);
    const inertial = m.massMatrix!.matvec(
      Array.from(m.velocity, (v, i) => (v - previous[i]!) / dt + 0.5 * v)
    );
    expect(result.dissipated).toBeGreaterThan(0);
    for (let i = 0; i < inertial.length; i++) {
      const imbalance = result.internal[i]! + inertial[i]! - m.load[i]!;
      expect(imbalance).toBeCloseTo(m.reaction[i]!, 7);
    }
  }
  for (const [i, u] of dense.displacement.entries())
    expect(sparse.displacement[i]).toBeCloseTo(u, 10);
});

it('preserves midpoint energy and resolves the single free edge vibration analytically', () => {
  // Unit right tetrahedron, AB free along x. k = 6400 N/m, m = 8 rho V/105.
  const input = {
    massModel,
    nodes: parent.map((position, i) => ({ position, fixed: [i !== 4, true, true] })),
    elements: [{ ...quad, density: 3, young: 12000 }],
  };
  const omega = Math.sqrt(6400 / (4 / 105));
  for (const m of [createStructure(input), createSparseStructure(input)]) {
    const mode =
      m.type === 'structure' ? structureModes(m)[0]! : sparseStructureModes(m, 1).modes[0]!;
    expect(mode.frequency).toBeCloseTo(omega / (2 * Math.PI), 10);
    const errors = [];
    for (const n of [8, 16, 32]) {
      m.displacement[12] = 0.001;
      m.velocity.fill(0);
      for (let i = 0; i < n; i++) {
        if (m.type === 'structure') stepStructure(m, 0.005 / n, 'implicit-midpoint');
        else stepSparseStructure(m, 0.005 / n, 'implicit-midpoint');
      }
      const e = structureEnergy(m);
      expect(e.elastic + e.kinetic).toBeCloseTo(0.0032, 12);
      errors.push(Math.abs(m.displacement[12]! - 0.001 * Math.cos(0.005 * omega)));
    }
    expect(errors[0]! / errors[1]!).toBeGreaterThan(3.93);
    expect(errors[1]! / errors[2]!).toBeGreaterThan(3.93);
  }
});

it('supports adaptive transient integration and rolls back failed nonlinear or PCG steps', () => {
  const options = { ...chain(1), damping: 0 };
  const dt = 0.02,
    omega = Math.sqrt(1500);
  for (const m of [createSolid(options), createSparseSolid(options)]) {
    m.displacement[3] = 0.01;
    expect(() => stepAdaptive(m, dt, { maxAttempts: 1, relativeTolerance: 1e-6 })).toThrow(
      AdaptiveStepError
    );
    expect(m.time).toBe(0);
    expect(m.displacement[3]).toBe(0.01);
    const report = stepAdaptive(m, dt, { relativeTolerance: 1e-5 });
    expect(report.rejected).toBeGreaterThan(0);
    expect(m.displacement[3]).toBeCloseTo(0.01 * Math.cos(dt * omega), 5);
    expect(m.velocity[3]).toBeCloseTo(-0.01 * omega * Math.sin(dt * omega), 4);
  }
  const s = createSparseStructure(quadratic());
  s.load[14] = 1;
  const state = () => [s.velocity.slice(), s.displacement.slice(), s.reaction.slice(), s.time];
  const before = state();
  expect(() => stepSparseStructure(s, 0.01, 'implicit-midpoint', { maxIterations: 1 })).toThrow(
    SparseSolveError
  );
  expect(state()).toEqual(before);
});

it('loads YAML and JSON with inertia and rejects unknown mass choices', () => {
  const yaml = loadContinuum(
    readFileSync(new URL('../../examples/consistent-mass.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  const json = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-solid', options: quadratic() })
  );
  if (yaml.type !== 'sparse-structure' || json.type !== 'sparse-solid') throw Error();
  expect(yaml.massMatrix!.rows).toBe(30);
  expect(json.massMatrix!.rows).toBe(30);
  for (const type of [
    'structure',
    'sparse-structure',
    'solid',
    'sparse-solid',
    'plastic',
    'sparse-plastic',
    'finite-plastic',
    'sparse-finite-plastic',
  ]) {
    const spec = {
      version: 1,
      type,
      options: {
        ...quadratic(),
        elements: [{ ...quad, ...(type.includes('plastic') && { yieldStress: 40 }) }],
        massModel: 'row-sum',
      },
    };
    expect(() => loadContinuum(JSON.stringify(spec))).toThrow(/massModel/);
  }
});

it('retains physical inertia with the Chrono corner frame and recovers constrained motion', () => {
  const input = quadratic();
  const options = {
    nodes: input.nodes,
    elements: input.elements,
    massModel,
    material: 'corotational',
    corotation: 'chrono-10',
  } as const;
  const dense = createSolid(options),
    sparse = createSparseSolid(options);
  const linear = createStructure({ ...input, quadraticConvention: 'chrono-10' });
  const element = sparse.elements[0]!;
  if (element.type !== 'tetra') throw Error();
  expect(element.quadratic!.massVolume).toBe(element.volume);
  const reference = createStructure(input);
  expect(sparse.massMatrix!.data).toEqual(reference.massMatrix!.data);
  for (const m of [dense, sparse, linear]) {
    m.load[13] = -1;
    m.load[29] = 0.35;
  }
  // Fixed corners suppress frame rotation. The linear and corotated equations agree.
  for (let k = 0; k < 4; k++) {
    stepStructure(linear, 0.0005);
    stepSolid(dense, 0.0005);
    stepSparseSolid(sparse, 0.0005);
  }
  for (const m of [dense, sparse])
    for (const [i, d] of linear.displacement.entries()) {
      expect(m.displacement[i]).toBeCloseTo(d, 11);
      expect(m.reaction[i]).toBeCloseTo(linear.reaction[i]!, 9);
    }
});
