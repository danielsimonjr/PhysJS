import { it, expect } from 'bun:test';
import {
  createTriangleShell,
  createSparseTriangleShell,
  solveTriangleShell,
  solveSparseTriangleShell,
  stepTriangleShell,
  stepSparseTriangleShell,
  triangleShellModes,
  sparseTriangleShellModes,
  triangleShellResponse,
  sparseTriangleShellResponse,
  stepAdaptive,
  AdaptiveStepError,
  type TriangleShellOptions,
} from '../src/index';
const iso = { young: 2100000, poisson: 0.26, density: 1200, thickness: 0.012 };
const D = (iso.young * iso.thickness ** 3) / (12 * (1 - iso.poisson ** 2));
const all = [true, true, true];
const length = 0.8,
  upper = 0.43,
  lower = 0.29;
function fold(angle = 0, freeZ = false): TriangleShellOptions {
  return {
    nodes: [
      { position: [0, 0, 0], fixed: all },
      { position: [length, 0, 0], fixed: all },
      { position: [0.17, upper, 0], fixed: all },
      {
        position: [0.22, -lower * Math.cos(angle), lower * Math.sin(angle)],
        fixed: [true, true, !freeZ],
      },
    ],
    elements: [
      { nodes: [0, 1, 2], ...iso },
      { nodes: [1, 0, 3], ...iso },
    ],
  };
}
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-9) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(tol);
};
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((v, x, i) => v + x * b[i]!, 0);
const foldPosition = (from: number, to: number) => [
  0,
  lower * (Math.cos(from) - Math.cos(to)),
  lower * (Math.sin(to) - Math.sin(from)),
];

it('measures a finite fold across unequal triangle heights, including reaction direction and branch crossing', () => {
  for (const [start, end] of [
    [0, 1.2],
    [-0.32, -1.3],
    [3.12, 3.24],
  ] as const) {
    const o = fold(start),
      d = createTriangleShell(o),
      s = createSparseTriangleShell(o);
    expect(s.elements[0]!.neighbours).toEqual([-1, -1, 1]);
    expect(s.elements[0]!.nodes).toEqual([0, 1, 2, 3]);
    expect(triangleShellResponse(d).elastic).toBeLessThan(1e-22);
    const target = foldPosition(start, end);
    d.prescribed.set(target, 9);
    s.prescribed.set(target, 9);
    solveTriangleShell(d);
    solveSparseTriangleShell(s);
    close(d.reaction, s.reaction);
    const r = triangleShellResponse(d),
      theta = end - start;
    const moment = (2 * D * length * theta) / (upper + lower);
    expect(r.elastic).toBeCloseTo(0.5 * moment * theta, 10);
    for (const e of r.elements) {
      close(e.strain, [0, 0, 0]);
      close(e.curvature, [0, (-2 * theta) / (upper + lower), 0]);
      expect(e.moment[1]).toBeCloseTo(-moment / length, 10);
      expect(e.layers[0]!.top.strain[1]).toBeCloseTo(
        (-iso.thickness * theta) / (upper + lower),
        11
      );
    }
    close(
      d.reaction.slice(9),
      [0, (moment * Math.sin(end)) / lower, (moment * Math.cos(end)) / lower],
      1e-8
    );
  }
});

it('recovers a supported hinge frequency with either mass and integrates its small-amplitude response', () => {
  for (const massModel of ['lumped', 'consistent'] as const) {
    const o = { ...fold(0, true), massModel };
    const d = createTriangleShell(o),
      s = createSparseTriangleShell(o);
    const stiffness = (2 * length * D) / ((upper + lower) * lower ** 2);
    const m = (iso.density * iso.thickness * length * lower) / (massModel === 'lumped' ? 6 : 12);
    const w = Math.sqrt(stiffness / m);
    expect(triangleShellModes(d)[0]!.frequency).toBeCloseTo(w / (2 * Math.PI), 10);
    expect(sparseTriangleShellModes(s, 1).modes[0]!.frequency).toBeCloseTo(w / (2 * Math.PI), 10);
    const dt = 0.005,
      force = 1e-6;
    d.load[11] = force;
    s.load[11] = force;
    stepTriangleShell(d, dt, { absoluteTolerance: 1e-13 });
    stepSparseTriangleShell(s, dt, { absoluteTolerance: 1e-13 });
    expect(d.displacement[11]).toBeCloseTo(force / (stiffness + m / dt ** 2), 15);
    close(d.displacement, s.displacement, 1e-14);
    const duration = 0.04,
      tol = {
        relativeTolerance: 1e-5,
        velocityTolerance: 1e-13,
        displacementTolerance: 1e-14,
        newton: { absoluteTolerance: 1e-13 },
      };
    const next = createSparseTriangleShell(o);
    next.load[11] = force;
    expect(stepAdaptive(next, duration, tol).accepted).toBeGreaterThan(0);
    expect(
      Math.abs(next.displacement[11]! - (force * (1 - Math.cos(w * duration))) / stiffness)
    ).toBeLessThan(1e-12);
  }
}, 30000);

it('preserves a closed constant-strain membrane patch with an automatic opposite-vertex stencil', () => {
  // A tetrahedral surface has one unique neighbouring vertex per face
  // even though all three edges bend.
  const o = {
    nodes: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].map((position) => ({ position })),
    elements: [
      [0, 2, 1],
      [0, 1, 3],
      [0, 3, 2],
      [1, 2, 3],
    ].map((nodes) => ({ nodes, ...iso, pressure: 23 })),
  };
  const s = createSparseTriangleShell(o);
  const stretch = 1.14,
    u = s.rest.map((v) => v * (stretch - 1));
  const r = sparseTriangleShellResponse(s, u);
  for (const face of s.elements) expect(face.nodes).toHaveLength(4);
  const strain = (stretch ** 2 - 1) / 2;
  const n = (iso.young * iso.thickness * strain) / (1 - iso.poisson);
  for (const q of r.elements) {
    close(q.membrane, [n, n, 0], 1e-8);
    close(q.curvature, [0, 0, 0]);
  }
  const sum = (v: Float64Array) =>
    [0, 1, 2].map((k) => v.reduce((a, x, i) => a + (i % 3 === k ? x : 0), 0));
  close(sum(s.load), [0, 0, 0]);
  close(sum(r.internal), [0, 0, 0], 1e-8);
  expect(dot(s.load, s.rest)).toBeCloseTo(23 / 2, 11);
});

it('converges quadratically in cylindrical bending energy with no membrane strain', () => {
  const radius = 0.42,
    width = 0.23;
  let previous = Infinity;
  for (const count of [2, 4, 8, 16]) {
    const l = 1 / count,
      turn = 2 * Math.asin(l / (2 * radius));
    const nodes = [],
      elements = [],
      u = [];
    for (let i = 0; i <= count; i++) {
      for (const j of [0, 1]) {
        nodes.push({ position: [i * l, j * width, 0] });
        u.push(radius * Math.sin(i * turn) - i * l, 0, radius * (1 - Math.cos(i * turn)));
      }
      if (i === count) continue;
      const a = 2 * i;
      elements.push({ ...iso, nodes: [a, a + 2, a + 3] }, { ...iso, nodes: [a, a + 3, a + 1] });
    }
    const s = createSparseTriangleShell({ nodes, elements });
    const r = sparseTriangleShellResponse(s, Float64Array.from(u));
    for (const e of r.elements) close(e.strain, [0, 0, 0], 1e-13);
    // One half-cell of end area on each free boundary has no neighbour.
    const length = (count - 1) * l;
    expect(r.elastic).toBeCloseTo(0.5 * D * width * length * (turn / l) ** 2, 11);
    const error = Math.abs(r.elastic / ((0.5 * D * width * length) / radius ** 2) - 1);
    expect(error).toBeLessThan(previous / 3.95);
    previous = error;
  }
}, 30000);

it('scatters distributed pressure, gravity and support acceleration including consistent mass coupling', () => {
  const nodes = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ].map((position) => ({ position, fixed: all }));
  const d = createTriangleShell({
    nodes,
    elements: [{ ...iso, nodes: [0, 1, 2], pressure: 12 }],
    gravity: [0, 0, -2],
    massModel: 'consistent',
  });
  const m = 0.5 * iso.density * iso.thickness;
  expect(d.massMatrix!.get(2, 5)).toBeCloseTo(m / 12, 12);
  expect(d.load[2]).toBeCloseTo(2 - (2 * m) / 3, 12);
  for (const i of [2, 5, 8]) d.prescribed[i] = 0.001;
  stepTriangleShell(d, 0.01);
  for (const i of [2, 5, 8]) {
    expect(d.velocity[i]).toBeCloseTo(0.1, 12);
    expect(d.reaction[i]).toBeCloseTo((12 * m) / 3 - 2, 10);
  }
});

it('rejects bad topology, collapsed patches and unsupported inputs without committing a failed step', () => {
  const base = fold(),
    first = base.elements[0]!;
  const mesh = (nodes: number[]) =>
    createTriangleShell({ ...base, elements: [first, { ...iso, nodes }] });
  expect(() => mesh([0, 1, 2])).toThrow(/Duplicate/);
  expect(() => mesh([0, 1, 3])).toThrow(/winding/);
  expect(() => mesh([1, 0, 4])).toThrow(/node/);
  expect(() => mesh([0, 2, 2])).toThrow(/distinct/);
  expect(() =>
    createTriangleShell({
      ...base,
      nodes: [...base.nodes, { position: [2, 1, 0] }],
      elements: [...base.elements, { nodes: [1, 0, 4], ...iso }],
    })
  ).toThrow(/Nonmanifold/);
  expect(() =>
    createTriangleShell({ ...base, elements: [{ nodes: [0, 1, 2], layers: [] }] })
  ).toThrow(/layup/);
  expect(() =>
    createSparseTriangleShell({
      ...base,
      nodes: base.nodes.map((n) => ({ position: [n.position[0]!, 0, 0] })),
    })
  ).toThrow(/Degenerate/);
  const d = createTriangleShell({ ...base, formulation: 'chrono-10' });
  expect(() => triangleShellModes(d)).toThrow(/variational/);
  d.prescribed[10] = lower;
  expect(() => solveTriangleShell(d)).toThrow(/Collapsed/);
  expect(d.displacement).toEqual(new Float64Array(12));
  const s = createSparseTriangleShell(fold(0, true));
  s.load[11] = 2;
  stepSparseTriangleShell(s, 0.01);
  const state = () => [
    s.time,
    s.displacement.slice(),
    s.velocity.slice(),
    s.reaction.slice(),
    s.previousLoad.slice(),
  ];
  const saved = state();
  s.load[11] = 1000;
  expect(() => stepSparseTriangleShell(s, 0.05, { maxIterations: 1 })).toThrow();
  expect(() => stepAdaptive(s, 0.05, { initialStep: 0.001, maxAttempts: 1 })).toThrow(
    AdaptiveStepError
  );
  expect(state()).toEqual(saved);
}, 30000);

it('equilibrates a nonlinear load reversal against the exact membrane and bending force of a folded pair', () => {
  const options = fold(0, true);
  const d = createTriangleShell(options),
    s = createSparseTriangleShell(options);
  const modulus = (iso.young * iso.thickness) / (1 - iso.poisson ** 2);
  for (const z of [0.02, -0.012, 0]) {
    const angle = Math.atan2(z, lower);
    const membrane = (length * modulus * (z / lower) ** 3) / 4;
    const bending = (2 * length * D * angle * lower) / ((upper + lower) * (lower ** 2 + z ** 2));
    d.load[11] = s.load[11] = membrane + bending;
    const settings = { steps: 4, absoluteTolerance: 1e-12, relativeTolerance: 1e-12 };
    solveTriangleShell(d, settings);
    solveSparseTriangleShell(s, settings);
    expect(d.displacement[11]).toBeCloseTo(z, 11);
    close(s.displacement, d.displacement, 1e-12);
    close(s.reaction, d.reaction);
    expect(s.reaction[2]! + s.reaction[5]! + s.reaction[8]!).toBeCloseTo(-s.load[11]!, 10);
  }
});

it('is invariant to cyclic relabeling of an isotropic patch with three nonzero folds', () => {
  const positions = [
    [0, 0, 0],
    [0.8, 0.1, 0],
    [0.19, 0.52, 0],
    [0.8, 0.5, 0.1],
    [-0.3, 0.45, 0.05],
    [0.3, -0.6, -0.1],
  ];
  const triangles = [
    [0, 1, 2],
    [3, 2, 1],
    [4, 0, 2],
    [5, 1, 0],
  ];
  function state(shift: number) {
    const s = createTriangleShell({
      nodes: positions.map((position) => ({ position })),
      elements: triangles.map((t) => ({
        ...iso,
        nodes: [...t.slice(shift), ...t.slice(0, shift)],
      })),
    });
    return triangleShellResponse(
      s,
      s.rest.map((_, i) => 0.05 * Math.cos(i + 1))
    );
  }
  const a = state(0);
  for (const i of [1, 2]) {
    const b = state(i);
    expect(a.elastic).toBeCloseTo(b.elastic, 10);
    close(a.internal, b.internal, 1e-9);
    close(a.tangent.flat(), b.tangent.flat(), 1e-9);
  }
});
