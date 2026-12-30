import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createStructure,
  createSparseStructure,
  createSolid,
  createSparseSolid,
  solveSolid,
  solveSparseSolid,
  solveStatic,
  solveSparseStatic,
  stepStructure,
  stepSparseStructure,
  stepAdaptive,
  solidResponse,
  sparseSolidResponse,
  solidStressAt,
  tetraStressAt,
  tetraPoint,
  tetraVolume,
  tetraFaceForces,
  structureModes,
  sparseStructureModes,
  structureEnergy,
  solidModes,
  sparseSolidModes,
  loadContinuum,
  serializeContinuum,
  type SolidOptions,
  type Structure,
  type SparseStructure,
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
type MapFn = (r: number, s: number, t: number) => number[];
const standard: MapFn = (r, s, t) => [r, s, t];
const bulb: MapFn = (r, s, t) => [r * (1 + 0.8 * s), s, t];
function cell(shape: MapFn = standard) {
  return {
    nodes: parent.map(([x, y, z]) => ({
      position: shape(x, y, z),
      fixed: [x === 0, y === 0, z === 0],
    })),
    elements: [
      {
        type: 'tetra',
        order: 2,
        nodes: parent.map((_, i) => i),
        density: 3,
        young: 12000,
        poisson: 0.25,
      } as const,
    ],
  };
}

it('interpolates quadratic fields and integrates the exact curved volume in either orientation', () => {
  for (const sign of [1, -1]) {
    const model = createStructure(cell((r, s, t) => [sign * r * (1 + 0.8 * s), s, t]));
    // det J = ±(1+0.8 s), whose mean is ±1.2.
    expect(model.elements[0]!.volume).toBeCloseTo(0.2, 13);
    expect(model.mass.reduce((a, b) => a + b, 0)).toBeCloseTo(0.6, 13);
    for (const [i, p] of parent.entries()) {
      const point = tetraPoint(model, 0, p);
      expect(point.weights.map(Math.abs)).toEqual(parent.map((_, j) => Number(i === j)));
      expect(point.position.map(Math.abs)).toEqual(
        Array.from(model.rest.slice(3 * i, 3 * i + 3), Math.abs)
      );
      model.displacement[3 * i] = 0.01 * p[0] ** 2;
      model.velocity[3 * i + 1] = 2 * p[1] * p[2];
    }
    const q = tetraPoint(model, 0, [0.2, 0.3, 0.1]);
    expect(q.rest[0]).toBeCloseTo(sign * 0.248, 13);
    expect(q.position[0]).toBeCloseTo(sign * 0.248 + 0.0004, 13);
    expect(q.velocity[1]).toBeCloseTo(0.06, 13);
    expect(q.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);
    for (let i = 0; i < 3; i++)
      expect(q.gradients.reduce((a, g) => a + g[i]!, 0)).toBeCloseTo(0, 13);
    const strain = tetraStressAt(model, 0, [0.2, 0.3, 0.1]).strain;
    expect(strain[0]![0]).toBeCloseTo((sign * 0.004) / 1.24, 12);
    expect(strain[0]![1]).toBeCloseTo((-0.002 * 0.8 * 0.2) / 1.24, 12);
  }
});

it('integrates pressure on curved faces with consistent virtual work and zero net force and torque', () => {
  for (const sign of [1, -1]) {
    const mesh = cell((r, s, t) => [sign * r * (1 + 0.8 * s), s, t]);
    const s = createStructure(mesh);
    for (let f = 0; f < 4; f++) {
      const forces = tetraFaceForces(s, 0, f, 12);
      for (const [i, v] of forces.entries()) s.load[i]! += v;
    }
    // F=-p dV/dX. Check every component independently by perturbing the geometry.
    for (const [i, v] of s.load.entries()) {
      const h = 1e-5;
      function volume(delta: number) {
        const trial = s.displacement.slice();
        trial[i] = delta;
        return tetraVolume(s, 0, trial);
      }
      expect(v).toBeCloseTo((-12 * (volume(h) - volume(-h))) / (2 * h), 8);
    }
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      let force = 0,
        torque = 0;
      for (let a = 0; a < s.mass.length; a++) {
        force += s.load[3 * a + i]!;
        torque += s.rest[3 * a + j]! * s.load[3 * a + k]! - s.rest[3 * a + k]! * s.load[3 * a + j]!;
      }
      expect(force).toBeCloseTo(0, 12);
      expect(torque).toBeCloseTo(0, 12);
    }
    solveStatic(s);
    // K=8000 Pa, so equal axial strain is -12/(3K).
    for (const [i, v] of s.displacement.entries()) expect(v).toBeCloseTo(-0.0005 * s.rest[i]!, 12);
  }
});

it('certifies the entire cubic determinant including interior folds invisible at quadrature points', () => {
  // Both maps have the same positive corner and quadrature determinants
  // in sign. The second becomes negative between sampled points.
  const twisted =
    (b: number): MapFn =>
    (r, s, t) => [r, (r - 0.55) * s + 0.03 * t, (r - 0.55) * t + b * s];
  // det J=(r-.55)^2+0.0009. Mixed Bernstein signs require subdivision.
  const good = createStructure(cell(twisted(-0.03)));
  expect(good.elements[0]!.volume).toBeCloseTo((0.1 - 1.1 / 4 + 0.55 ** 2 + 0.0009) / 6, 12);
  // det J=(r-.55)^2-0.0009 is negative on 0.52<r<0.58.
  const bad = cell(twisted(0.03));
  expect(() => createStructure(bad)).toThrow(/Folded/);
  expect(() => createSparseSolid(bad)).toThrow(/Folded/);
  const d = createSolid(cell()),
    s = createSparseSolid(cell());
  const u = Float64Array.from(
    bad.nodes.flatMap((n) => n.position),
    (x, i) => x - d.rest[i]!
  );
  expect(() => solidResponse(d, u)).toThrow(/Folded/);
  expect(() => tetraVolume(d, 0, u)).toThrow(/Folded/);
  expect(() => sparseSolidResponse(s, u)).toThrow(/Folded/);
  expect(() => solidStressAt(d, 0, [0, 0, 0], u)).toThrow(/Folded/);
  // A valid initial point and a failed Newton correction leave all state intact.
  for (const m of [d, s]) {
    m.load[3] = -2000;
    const original = structuredClone(m);
    expect(() =>
      m.type === 'solid'
        ? solveSolid(m, { maxIterations: 1 })
        : solveSparseSolid(m, { maxIterations: 1 })
    ).toThrow();
    expect(m).toEqual(original);
  }
});

it('differentiates nonuniform hyperelastic energy and all tangent entries on a curved mesh', () => {
  for (const material of ['stvk', 'neo-hookean'] as const) {
    const mesh = { ...cell(bulb), material };
    const d = createSolid(mesh),
      s = createSparseSolid(mesh);
    const u = Float64Array.from(d.rest, (_, i) => 0.009 * Math.cos(0.4 * i));
    const r = solidResponse(d, u),
      csr = sparseSolidResponse(s, u);
    expect(r.elements[0]!).toEqual(solidStressAt(d, 0, [0.25, 0.25, 0.25], u));
    expect(r.internal).toEqual(csr.internal);
    expect(r.elastic).toBeCloseTo(csr.elastic, 12);
    const h = 1e-6;
    for (let i = 0; i < u.length; i++) {
      const a = u.slice(),
        b = u.slice();
      a[i]! += h;
      b[i]! -= h;
      const upper = solidResponse(d, a),
        lower = solidResponse(d, b);
      expect(r.internal[i]).toBeCloseTo((upper.elastic - lower.elastic) / (2 * h), 5);
      for (let j = 0; j < u.length; j++) {
        const k = r.tangent[j]![i]!;
        expect(k).toBeCloseTo((upper.internal[j]! - lower.internal[j]!) / (2 * h), 5);
        expect(k).toBeCloseTo(r.tangent[i]![j]!, 9);
        expect(k).toBeCloseTo(csr.tangent.get(j, i), 10);
      }
    }
    const turn = d.rest.map((x, i) =>
      i % 3 === 0 ? 1 - d.rest[i + 1]! - x : i % 3 === 1 ? 0.3 + d.rest[i - 1]! - x : -0.1
    );
    const rigid = solidResponse(d, turn);
    expect(Math.abs(rigid.elastic)).toBeLessThan(1e-10);
    expect(Math.hypot(...rigid.internal)).toBeLessThan(1e-9);
    const tangent = createStructure(meshForStructure(mesh));
    const initial = solidResponse(d).tangent;
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < 30; j++) expect(initial[i]![j]).toBeCloseTo(tangent.stiffness[i]![j]!, 9);
  }
}, 30000);

function meshForStructure({ nodes, elements }: SolidOptions) {
  return { nodes, elements };
}

it('matches the analytic one-axis vibration, midpoint work and time convergence in both modal solvers', () => {
  const opts = cell();
  opts.nodes.forEach((node, i) => (node.fixed = [i !== 4, true, true]));
  const d = createStructure(opts),
    s = createSparseStructure(opts);
  // ∫(∂i N_AB)^2=16 V/10 for each axis i on a unit-axis tetrahedron.
  // k = 16 V (λ+4μ)/10 = 6400, m = 0.05.
  const omega = Math.sqrt(128000),
    frequency = omega / (2 * Math.PI);
  expect(d.stiffness[12]![12]).toBeCloseTo(6400, 8);
  expect(structureModes(d)[0]!.frequency).toBeCloseTo(frequency, 8);
  expect(sparseStructureModes(s, 1).modes[0]!.frequency).toBeCloseTo(frequency, 8);
  expect(solidModes(createSolid(opts))[0]!.frequency).toBeCloseTo(frequency, 8);
  expect(sparseSolidModes(createSparseSolid(opts), 1).modes[0]!.frequency).toBeCloseTo(
    frequency,
    8
  );
  function check(m: Structure | SparseStructure, n: number) {
    const T = 0.005;
    m.displacement[12] = 0.001;
    for (let i = 0; i < n; i++) {
      if (m.type === 'structure') stepStructure(m, T / n, 'implicit-midpoint');
      else stepSparseStructure(m, T / n, 'implicit-midpoint');
    }
    const energy = structureEnergy(m);
    expect(energy.elastic + energy.kinetic).toBeCloseTo(0.0032, 10);
    return Math.abs(m.displacement[12]! - 0.001 * Math.cos(omega * T));
  }
  const a = check(d, 8),
    b = check(s, 16),
    c = check(createStructure(opts), 32);
  expect(a / b).toBeGreaterThan(3.94);
  expect(b / c).toBeGreaterThan(3.98);
});

it('rejects unsupported interpolation, mismatched edge ownership and invalid reference queries', () => {
  const input = cell(),
    element = input.elements[0]!;
  expect(() =>
    createStructure({ ...input, elements: [{ ...element, nodes: element.nodes.slice(0, 4) }] })
  ).toThrow(/connectivity/);
  const mixed = {
    ...input,
    elements: [element, { ...element, order: 1, nodes: element.nodes.slice(0, 4) } as const],
  };
  expect(() => createSparseStructure(mixed)).toThrow(/midside/);
  const mismatch = {
    ...input,
    nodes: [...input.nodes, input.nodes[4]!],
    elements: [element, { ...element, nodes: element.nodes.map((k, i) => (i === 4 ? 10 : k)) }],
  };
  expect(() => createStructure(mismatch)).toThrow(/midside/);
  const plastic = {
    ...input,
    elements: [{ ...element, nodes: element.nodes.slice(0, 4), yieldStress: 40 }],
  };
  for (const type of ['plastic', 'finite-plastic', 'sparse-plastic', 'sparse-finite-plastic']) {
    expect(() => loadContinuum(JSON.stringify({ version: 1, type, options: plastic }))).toThrow(
      /connectivity/
    );
  }
  expect(() =>
    loadContinuum(
      JSON.stringify({
        version: 1,
        type: 'structure',
        options: { ...input, elements: [{ ...element, order: 3 }] },
      })
    )
  ).toThrow(/order/);
  const m = createSparseStructure(input);
  expect(() => tetraPoint(m, 0, [0.5, 0.5, 0.01])).toThrow(/outside/);
  expect(() => tetraStressAt(m, 1, [0.2, 0.1, 0.1])).toThrow(/index/);
  expect(() => tetraFaceForces(m, 0, 4, 1)).toThrow(/corner/);
  expect(() => tetraFaceForces(m, 0, 1, () => [NaN, 0, 0])).toThrow();
});

it('loads public JSON and YAML examples, equilibrates curved pressure and restores the reference deformation', () => {
  const read = (path: string) =>
    readFileSync(new URL('../../examples/' + path, import.meta.url), 'utf8');
  const linear = loadContinuum(read('quadratic-tetra.yaml'), 'yaml');
  const s = loadContinuum(read('curved-tetra.json'));
  if (linear.type !== 'sparse-structure' || s.type !== 'sparse-solid') throw Error();
  solveSparseStatic(linear);
  expect(linear.displacement[13]).toBeCloseTo(-0.0011710845698410062, 9);
  const options = JSON.parse(read('curved-tetra.json')).options as SolidOptions;
  const text = serializeContinuum({ version: 1, type: 'solid', options }, 'yaml');
  const d = loadContinuum(text, 'yaml');
  if (d.type !== 'solid') throw Error();
  let stretch = 1;
  for (let i = 0; i < 8; i++) {
    const P = 4800 * (stretch - 1 / stretch) + (14400 * Math.log(stretch)) / stretch;
    const derivative =
      4800 * (1 + 1 / stretch ** 2) + (14400 * (1 - Math.log(stretch))) / stretch ** 2;
    stretch -= (P + 240) / derivative;
  }
  for (const m of [d, s]) {
    for (let face = 0; face < 4; face++) {
      const loads = tetraFaceForces(m, 0, face, 240);
      for (const [i, v] of loads.entries()) m.load[i]! += v;
    }
    const solve = () =>
      m.type === 'solid' ? solveSolid(m, { steps: 4 }) : solveSparseSolid(m, { steps: 4 });
    expect(solve().residual).toBeLessThan(1e-7);
    const stress = solidStressAt(m, 0, [0.25, 0.25, 0.25]);
    expect(stress.jacobian).toBeCloseTo(stretch ** 3, 9);
    expect(stress.piola[1]![1]).toBeCloseTo(-240, 6);
    expect(stress.stress[0]![0]).toBeCloseTo(-240 / stretch ** 2, 6);
    for (const [j, u] of m.displacement.entries())
      expect(u).toBeCloseTo((stretch - 1) * m.rest[j]!, 9);
    m.load.fill(0);
    solve();
    expect(Math.hypot(...m.displacement)).toBeLessThan(1e-9);
  }
}, 30000);

it('preserves accelerated rigid motion in adaptive dense and sparse hyperelastic dynamics', () => {
  const base = cell(bulb);
  const options = {
    nodes: base.nodes.map((n) => ({ position: n.position })),
    elements: base.elements,
    gravity: [1.5, -9.81, 0],
  };
  const dt = 0.02;
  for (const m of [createSolid(options), createSparseSolid(options)]) {
    const report = stepAdaptive(m, dt, { relativeTolerance: 1e-5 });
    expect(report.reason).toBe('completed');
    expect(m.time).toBeCloseTo(dt, 12);
    for (const [i, x] of m.displacement.entries()) {
      const g = options.gravity[i % 3]!;
      expect(x).toBeCloseTo(0.5 * g * dt ** 2, 9);
      expect(m.velocity[i]).toBeCloseTo(g * dt, 9);
    }
  }
}, 30000);

it('keeps geometry and load interpolation separate from the optional native stiffness and inertia', () => {
  const options = cell(bulb);
  const create = (quadraticConvention: 'isoparametric' | 'chrono-10') =>
    createStructure({ ...options, quadraticConvention });
  const a = create('isoparametric'),
    b = create('chrono-10');
  const q = [0.2, 0.3, 0.1];
  expect(a.elements[0]!.volume).toBeCloseTo(b.elements[0]!.volume, 13);
  expect(a.mass[0]).toBeCloseTo(0.06, 13);
  expect(b.mass[0]).toBeCloseTo(0.05, 13);
  for (const [i, p] of parent.entries())
    a.displacement[3 * i] = b.displacement[3 * i] = 0.01 * p[0];
  expect(tetraPoint(a, 0, q)).toEqual(tetraPoint(b, 0, q));
  expect(tetraStressAt(a, 0, q).strain[0]![0]).toBeCloseTo(0.01 / 1.24, 12);
  expect(tetraStressAt(b, 0, q).strain[0]![0]).toBeCloseTo(0.01 / 1.12, 12);
  expect(tetraFaceForces(a, 0, 0, 40)).toEqual(tetraFaceForces(b, 0, 0, 40));
  for (const type of ['solid', 'sparse-solid']) {
    expect(() =>
      loadContinuum(
        JSON.stringify({
          version: 1,
          type,
          options: { ...options, quadraticConvention: 'chrono-10' },
        })
      )
    ).toThrow(/quadraticConvention/);
  }
  expect(() =>
    loadContinuum(
      JSON.stringify({
        version: 1,
        type: 'structure',
        options: { ...options, quadraticConvention: 'invalid' },
      })
    )
  ).toThrow(/quadraticConvention/);
});

it('integrates polynomials up to degree five with positive reference weights', () => {
  // X=(r,s,t), F=diag(1+ar,1+bs,1+ct) gives a quartic StVK energy.
  const m = createSolid({ ...cell(), material: 'stvk' });
  const coefficients = [0.12, 0.18, -0.16];
  const u = m.rest.map((x, i) => 0.5 * coefficients[i % 3]! * x * x);
  const r = solidResponse(m, u);
  // ∫ r^i s^j t^k = i! j! k! / (i+j+k+3)!. Each Green strain
  // is a_i r_i + a_i² r_i²/2. Integrate μ E:E + (λ/2) tr(E)^2.
  const factorial = (n: number) => [1, 1, 2, 6, 24, 120, 720, 5040, 40320][n]!;
  let energy = 0;
  for (const [i, a] of coefficients.entries())
    for (const [j, b] of coefficients.entries()) {
      for (const p of [1, 2])
        for (const q of [1, 2]) {
          const moment =
            (i === j ? factorial(p + q) : factorial(p) * factorial(q)) / factorial(3 + p + q);
          energy += (((((i === j ? 7200 : 2400) * a ** p) / p) * b ** q) / q) * moment;
        }
    }
  expect(r.elastic).toBeCloseTo(energy, 10);
  const e = m.elements[0]!;
  if (e.type !== 'tetra') throw Error();
  const points = e.quadratic!.integration;
  expect(points).toHaveLength(14);
  expect(points.every((p) => p.volume > 0)).toBe(true);
  // The gradient of the B shape function is (4r−1,0,0). Recover r at each point.
  for (let degree = 0; degree <= 5; degree++)
    expect(
      points.reduce((sum, p) => sum + p.volume * ((p.gradients[1]![0]! + 1) / 4) ** degree, 0)
    ).toBeCloseTo(factorial(degree) / factorial(degree + 3), 14);
});

it('computes the physical deformed volume away from homogeneous strain', () => {
  const m = createSolid(cell());
  // x_i = X_i + a X_i²/2, so det(F)=∏(1+a X_i).
  const a = 0.5,
    u = m.rest.map((x) => (a * x * x) / 2);
  const exact = (1 + (3 * a) / 4 + (3 * a ** 2) / 20 + a ** 3 / 120) / 6;
  expect(tetraVolume(m, 0, u)).toBeCloseTo(exact, 13);
  const center = solidStressAt(m, 0, [0.25, 0.25, 0.25], u);
  expect(Math.abs(center.jacobian / 6 - exact)).toBeGreaterThan(0.001);
  expect(tetraVolume(m, 0)).toBeCloseTo(1 / 6, 13);
  const source = cell();
  const linear = createSolid({
    nodes: source.nodes.slice(0, 4),
    elements: [{ ...source.elements[0]!, order: 1, nodes: [0, 1, 2, 3] }],
  });
  expect(tetraVolume(linear, 0, u.slice(0, 12))).toBeCloseTo(1.25 ** 3 / 6, 13);
  const invalid = new Float64Array(12);
  invalid[3] = -1.001;
  expect(() => tetraVolume(linear, 0, invalid)).toThrow(/inverted/);
  expect(() => tetraVolume(m, 0, new Float64Array(1))).toThrow(/displacement/);
});
