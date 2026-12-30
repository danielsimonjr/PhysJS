import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamPoint,
  ancfBeamLayerPoint,
  ancfBeamPointLoad,
  ancfBeamMoment,
  ancfBeamSection,
  ancfBeamResponse,
  sparseAncfBeamResponse,
  ancfBeamModes,
  sparseAncfBeamModes,
  solveAncfBeam,
  solveSparseAncfBeam,
  stepAncfBeam,
  stepSparseAncfBeam,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type AncfQuadraticBeamOptions,
} from '../src/index';

const E = 1e6,
  rho = 500,
  width = 0.1,
  height = 0.08,
  k = 0.84,
  A = width * height;
const axis = [0, 1, 2];
function mesh(n = 1, free?: readonly number[]): AncfQuadraticBeamOptions {
  return {
    interpolation: 'quadratic',
    nodes: Array.from({ length: 2 * n + 1 }, (_, j) => ({
      position: [j / (2 * n), 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array.from({ length: 9 }, (_, i) => !j || (!!free && !free.includes(i))),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [2 * i, 2 * i + 2, 2 * i + 1],
      width,
      height,
      young: E,
      poisson: 0,
      density: rho,
      shearFactorY: k,
    })),
  };
}
it('reproduces the three-node consistent mass, gravity and axial stiffness matrices', () => {
  const s = createAncfBeam({ ...mesh(), gravity: [0, -9.81, 0] });
  expect(s.dofsPerNode).toBe(9);
  expect(s.rest.length).toBe(27);
  expect(s.totalMass).toBeCloseTo(A * rho, 12);
  const r = ancfBeamResponse(s);
  const dofs = [0, 18, 9],
    M = [
      [4, -1, 2],
      [-1, 4, 2],
      [2, 2, 16],
    ],
    K = [
      [7, 1, -8],
      [1, 7, -8],
      [-8, -8, 16],
    ];
  for (const [i, row] of dofs.entries()) {
    expect(s.load[row + 1]).toBeCloseTo((-9.81 * A * rho * (i === 2 ? 4 : 1)) / 6, 11);
    for (const [j, col] of dofs.entries()) {
      const mass = (A * rho * M[i]![j]!) / 30;
      expect(s.massMatrix.get(row, col)).toBeCloseTo(mass, 12);
      expect(s.massMatrix.get(row + 4, col + 4)).toBeCloseTo((mass * width ** 2) / 12, 13);
      expect(s.massMatrix.get(row + 8, col + 8)).toBeCloseTo((mass * height ** 2) / 12, 13);
      expect(r.tangent[row]![col]).toBeCloseTo((A * E * K[i]![j]!) / 3, 8);
    }
  }
});
it('applies a concentrated midpoint load and returns exact quadratic material point work', () => {
  const s = createAncfBeam(mesh());
  for (const j of axis) {
    const t = j / 2;
    s.displacement[9 * j] = 0.04 * t * t;
    s.displacement[9 * j + 1] = 0.026 * t;
    s.displacement[9 * j + 3] = 0.08 * t * t;
    s.displacement[9 * j + 7] = -0.13 * t * (1 - t);
    s.velocity[9 * j + 2] = 0.28 * t ** 2;
  }
  const t = 0.37,
    y = 0.035,
    z = -0.012,
    f = [3.1, 5, -6];
  const p = ancfBeamPoint(s, 0, t, 0.7, -0.3);
  expect(p.position[0]).toBeCloseTo(t + 0.04 * t * t + 0.08 * t * t * y, 13);
  expect(p.position[1]).toBeCloseTo(0.026 * t + y - 0.13 * t * (1 - t) * z, 13);
  expect(p.velocity[2]).toBeCloseTo(0.28 * t * t, 13);
  const load = ancfBeamPointLoad(s, 0, t, 0.7, -0.3, f);
  const work = load.reduce((sum, x, i) => sum + x * (s.rest[i]! + s.displacement[i]!), 0);
  expect(work).toBeCloseTo(
    f.reduce((a, x, i) => a + x * p.position[i]!, 0),
    12
  );
  const point = ancfBeamPointLoad(s, 0, 0.5, 1, 0, [0, 0, 3]);
  expect(Array.from(point.keys()).filter((i) => point[i] !== 0)).toEqual([11, 14]);
  expect(point[11]).toBe(3);
  expect(ancfBeamMoment(s, 1, point)[0]).toBeCloseTo(0.15, 13);
  expect(ancfBeamMoment(s, 1, point)[1]).toBeCloseTo((-0.15 * 0.08) / 4, 13);
  expect(() => ancfBeamMoment(s, 3)).toThrow();
});
it('solves exact prescribed uniaxial stress without a longitudinal slope coordinate', () => {
  const stretch = 1.04,
    stress = (E * (stretch ** 2 - 1)) / 2;
  const s = createSparseAncfBeam(mesh(3));
  s.load[54] = stretch * stress * A;
  solveSparseAncfBeam(s, { steps: 2 });
  for (let j = 0; j <= 6; j++)
    expect(s.displacement[j * 9]).toBeCloseTo(((stretch - 1) * j) / 6, 10);
  expect(s.reaction[0]).toBeCloseTo(-stretch * stress * A, 7);
  expect(ancfBeamSection(s, 1, 0.32).force[0]).toBeCloseTo(stretch * stress * A, 7);
}, 30000);
it('converges to independent Timoshenko bending compliance and clamped-free longitudinal vibration', () => {
  const I = (A * width ** 2) / 12,
    G = E / 2,
    F = 1e-4;
  const compliance = 1 / (3 * E * I) + 1 / (k * G * A);
  const axial = Math.sqrt(E / rho) / 4;
  let flex = Infinity,
    frequency = Infinity;
  for (const n of [1, 2, 4, 8, 16]) {
    const s = createSparseAncfBeam(mesh(n, [1, 3]));
    s.load[18 * n + 1] = F;
    solveSparseAncfBeam(s, { absoluteTolerance: 1e-12, relativeTolerance: 0 });
    const error = Math.abs(s.displacement[18 * n + 1]! / (F * compliance) - 1);
    expect(error).toBeLessThan(flex / 4);
    flex = error;
    const setup = mesh(n, [0]);
    const modes = sparseAncfBeamModes(createSparseAncfBeam(setup), 1);
    expect(modes.report.converged).toBe(true);
    const first = modes.modes[0]!.frequency;
    if (n <= 4) expect(ancfBeamModes(createAncfBeam(setup))[0]!.frequency).toBeCloseTo(first, 9);
    const relative = Math.abs(first / axial - 1);
    expect(relative).toBeLessThan(frequency / 12);
    frequency = relative;
  }
  expect(flex).toBeLessThan(3.1e-5);
  expect(frequency).toBeLessThan(6.5e-8);
}, 30000);
function composite(): AncfQuadraticBeamOptions {
  const m = mesh();
  return {
    ...m,
    nodes: m.nodes.map((node, i) => {
      const t = 0.3 * i,
        s = Math.sin(t),
        c = Math.cos(t);
      return {
        ...node,
        position: [s / 0.6, (1 - c) / 0.6, 0],
        directorY: [-s, c, 0],
        directorZ: [0, 0, 1],
      };
    }),
    elements: [
      {
        nodes: [0, 2, 1],
        length: 1,
        width,
        integration: 'full',
        layers: [
          { thickness: 0.03, density: 640, young: 1.6e6, poisson: 0.22, alphaDamp: 0.002 },
          { thickness: 0.05, density: 870, young: 2.1e6, poisson: 0.31, alphaDamp: 0.006 },
        ],
      },
    ],
  };
}
it('starts stress free on a curved layered geometry and remains objective under spin', () => {
  const s = createAncfBeam(composite());
  const c = Math.cos(0.79),
    q = Math.sin(0.79);
  for (let j = 0; j < s.rest.length; j += 3) {
    const x = s.rest[j]!,
      y = s.rest[j + 1]!,
      p = j % 9 === 0;
    const X = c * x - q * y + (p ? 2 : 0),
      Y = q * x + c * y - (p ? 1 : 0);
    s.displacement[j] = X - x;
    s.displacement[j + 1] = Y - y;
    s.displacement[j + 2] = p ? 3 : 0;
    s.velocity[j] = -1.3 * Y;
    s.velocity[j + 1] = 1.3 * X;
  }
  const r = ancfBeamResponse(s);
  expect(r.strainEnergy).toBeLessThan(1e-21);
  expect(r.materialPower).toBeLessThan(1e-21);
  expect(Math.max(...r.internal.map(Math.abs))).toBeLessThan(1e-9);
  const top = ancfBeamLayerPoint(s, 0, 1, 0.28, -0.3, -1);
  const bottom = ancfBeamLayerPoint(s, 0, 0, 0.28, -0.3, 1);
  expect(top.position).toEqual(bottom.position);
  expect(top.vonMises).toBeLessThan(1e-8);
  expect(Math.hypot(...ancfBeamSection(s, 0, 0.44).force)).toBeLessThan(1e-9);
});
it('differentiates middle and end loads in a moving layered beam with full integration', () => {
  const dense = createAncfBeam(composite()),
    sparse = createSparseAncfBeam(composite());
  const u = dense.rest.map((_, i) => 0.021 * Math.sin(0.83 * i));
  const v = dense.rest.map((_, i) => 0.24 * Math.cos(1.23 * i));
  const r = ancfBeamResponse(dense, u, v),
    p = sparseAncfBeamResponse(sparse, u, v);
  const h = 1e-6;
  for (const j of [10, 13, 16, 20, 23]) {
    const a = u.slice(),
      b = u.slice(),
      c = v.slice(),
      d = v.slice();
    a[j]! += h;
    b[j]! -= h;
    c[j]! += h;
    d[j]! -= h;
    const up = ancfBeamResponse(dense, a, v),
      um = ancfBeamResponse(dense, b, v),
      vp = ancfBeamResponse(dense, u, c),
      vm = ancfBeamResponse(dense, u, d);
    for (let i = 0; i < 27; i++) {
      expect((up.internal[i]! - um.internal[i]!) / (2 * h)).toBeCloseTo(r.tangent[i]![j]!, 4);
      expect((vp.internal[i]! - vm.internal[i]!) / (2 * h)).toBeCloseTo(r.dampingMatrix[i]![j]!, 5);
      expect(p.tangent.get(i, j)).toBeCloseTo(r.tangent[i]![j]!, 9);
      expect(p.dampingMatrix.get(i, j)).toBeCloseTo(r.dampingMatrix[i]![j]!, 9);
    }
  }
}, 30000);
it('rejects inversion between nodes and all axial integration stations', () => {
  // det J = (1+t/4) ((t-.31)^2-.001) (1+2t²) is positive at all
  // three nodes and at both sets of axial quadrature points.
  const m = mesh();
  const nodes = m.nodes.map((p, j) => {
    const t = j / 2;
    return {
      ...p,
      position: [t + 0.125 * t * t, 0, 0],
      directorY: [0, (t - 0.31) ** 2 - 0.001, 0],
      directorZ: [0, 0, 1 + 2 * t * t],
    };
  });
  expect(() => createAncfBeam({ ...m, nodes })).toThrow(/collapsed/);
  const s = createSparseAncfBeam(m);
  for (const [j, p] of nodes.entries()) {
    s.displacement[9 * j] = p.position[0]! - s.rest[9 * j]!;
    s.displacement[9 * j + 4] = p.directorY[1]! - 1;
    s.displacement[9 * j + 8] = p.directorZ[2]! - 1;
  }
  expect(() => sparseAncfBeamResponse(s)).toThrow(/collapsed/);
  expect(() => ancfBeamPoint(s, 0, 0.8)).toThrow(/collapsed/);
});
it('round trips both scenario encodings, advances gravity and rolls back failed solves', () => {
  const input = { ...mesh(2, axis), gravity: [0, -9.81, 0] };
  const options = {
    ...input,
    nodes: input.nodes.map((p) => ({ ...p, fixed: Array<boolean>(9).fill(false) })),
  };
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'ancf-beam', options }, 'json'),
    'json'
  );
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-ancf-beam', options }, 'yaml'),
    'yaml'
  );
  if (d.type !== 'ancf-beam' || s.type !== 'sparse-ancf-beam') throw Error('beam scenario');
  expect(d.interpolation).toBe('quadratic');
  expect(s.dofsPerNode).toBe(9);
  stepAncfBeam(d, 0.003);
  expect(stepAdaptive(s, 0.003).method).toBe('sdirk2');
  for (let j = 0; j < 5; j++) {
    expect(s.displacement[j * 9 + 1]).toBeCloseTo(-0.5 * 9.81 * 0.003 ** 2, 10);
    expect(d.displacement[j * 9 + 1]).toBeCloseTo(-9.81 * 0.003 ** 2, 10);
    expect(s.velocity[j * 9 + 1]).toBeCloseTo(-9.81 * 0.003, 10);
  }
  const capture = () =>
    structuredClone([s.time, s.velocity, s.displacement, s.reaction, s.previousLoad]);
  const previous = capture();
  s.load[11] = 400;
  expect(() => stepSparseAncfBeam(s, 0.04, { maxIterations: 1 })).toThrow();
  expect(capture()).toEqual(previous);
  const clamped = createAncfBeam(mesh());
  clamped.load[10] = 20;
  expect(() => solveAncfBeam(clamped, { maxIterations: 1 })).toThrow();
  expect(Math.max(...clamped.displacement.map(Math.abs))).toBe(0);
}, 30000);
it('rejects mixed interpolation, missing midpoint, invalid ordering and wrong nodal strides', () => {
  const m = mesh();
  for (const bad of [
    { interpolation: 'hermite' },
    { interpolation: 'cubic' },
    ...[
      [0, 2],
      [0, 1, 2],
      [0, 2, 2],
      [0, 2, 5],
    ].map((nodes) => ({ elements: [{ ...m.elements[0], nodes }] })),
    ...[
      { slope: [1, 0, 0] },
      { fixed: Array(12).fill(false) },
      { load: [0, 0, 0] },
      { velocity: [0] },
      { prescribed: [0] },
    ].map((x) => ({ nodes: [m.nodes[0], { ...m.nodes[1], ...x }, m.nodes[2]] })),
  ])
    expect(() => createAncfBeam({ ...m, ...bad } as AncfQuadraticBeamOptions)).toThrow();
});
