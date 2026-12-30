import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createTriangleShell,
  createSparseTriangleShell,
  solveTriangleShell,
  solveSparseTriangleShell,
  triangleShellLoadResponse,
  sparseTriangleShellLoadResponse,
  triangleShellResponse,
  sparseTriangleShellResponse,
  stepTriangleShell,
  stepSparseTriangleShell,
  loadContinuum,
  serializeContinuum,
  type TriangleShellOptions,
} from '../src/index';

// Project Chrono 10.0.0 ChLoaderPressure, ChLoaderForceOnSurface and
// ChElementShellBST. See the external control in TRIANGLE_SHELLS.md.
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-surface-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const close = (x: ArrayLike<number>, y: ArrayLike<number>, tol = 1e-11) => {
  expect(x.length).toBe(y.length);
  expect(Math.max(...Array.from(x, (v, i) => Math.abs(v - y[i]!)))).toBeLessThan(tol);
};
const iso = { young: 2100000, poisson: 0.26, density: 1200, thickness: 0.012 };
const traction = [5, -6, 15],
  endTraction = [-2, 10, 25];
const fixed = [true, true, true];

it('matches force and centered position derivatives of native pressure quadrature and two Gauss loads along an edge', () => {
  const rows = read('fields');
  expect(rows).toHaveLength(108);
  const nodes = rows.slice(0, 6).map((r) => ({ position: r.slice(4, 7) }));
  for (const mode of [0, 1, 2]) {
    const options: TriangleShellOptions = {
      nodes,
      elements: [
        [0, 1, 2],
        [3, 2, 1],
        [4, 0, 2],
        [5, 1, 0],
      ].map((nodes) => ({
        nodes,
        ...iso,
        followerPressure: mode === 2 ? 0 : 50,
        pressureArea: mode === 0 ? 'reference' : 'current',
      })),
      edgeLoads: mode === 2 ? [{ nodes: [5, 1], traction, endTraction }] : [],
    };
    const d = createTriangleShell(options),
      s = createSparseTriangleShell(options);
    const du = Array.from(s.rest, (_, i) => Math.cos(0.193 * (i + 1)));
    for (let pose = 0; pose < 6; pose++) {
      const data = rows.filter((r) => r[1] === mode && r[2] === pose);
      const u = Float64Array.from(data.flatMap((r) => r.slice(7, 10)));
      const a = triangleShellLoadResponse(d, u),
        b = sparseTriangleShellLoadResponse(s, u);
      close(a.force, b.force);
      close(
        a.force,
        data.flatMap((r) => r.slice(10, 13))
      );
      const y = b.tangent.matvec(du);
      close(
        y,
        a.tangent.map((row) => row.reduce((sum, x, i) => sum + x * du[i]!, 0))
      );
      close(
        y,
        data.flatMap((r) => r.slice(13)),
        5e-9
      );
    }
  }
});

it('recovers a mirrored pair of native triangles from one supported face at prescribed slopes', () => {
  const rows = read('slope');
  expect(rows).toHaveLength(18);
  const h = 0.43;
  const options = {
    nodes: [
      [0, 0, 0],
      [0.8, 0, 0],
      [0.17, h, 0],
    ].map((position) => ({ position, fixed })),
    elements: [{ nodes: [0, 1, 2], ...iso }],
    slopes: [{ nodes: [0, 1] }],
  };
  const d = createTriangleShell(options),
    s = createSparseTriangleShell(options);
  for (const r of rows) {
    const theta = r[2]!;
    d.slopeAngle[0] = s.slopeAngle[0] = r[1]!;
    d.prescribed.set([0, h * (Math.cos(theta) - 1), h * Math.sin(theta)], 6);
    s.prescribed.set(d.prescribed);
    solveTriangleShell(d);
    solveSparseTriangleShell(s);
    const a = triangleShellResponse(d),
      b = sparseTriangleShellResponse(s);
    close(d.reaction, s.reaction);
    close(d.reaction.slice(6), r.slice(3, 6));
    close(a.slopeReactions, b.slopeReactions);
    // Positive z curvature uses the opposite sign in the native BST law.
    close(
      [a.slopeReactions[0]!, -a.elements[0]!.curvature[1]!, -a.elements[0]!.moment[1]!],
      r.slice(6)
    );
    expect(a.slopeRotations[0]).toBeCloseTo(theta, 12);
  }
});

it('reproduces the active-only native load cursor on a supported laminate over 24 signed load and release steps', () => {
  const options: TriangleShellOptions = {
    formulation: 'chrono-10',
    loadAssembly: 'chrono-10',
    nodes: Array.from({ length: 10 }, (_, k) => {
      const i = k >> 1;
      return { position: [0.25 * i, 0.23 * (k % 2), 0.018 * i * i], ...(k < 4 && { fixed }) };
    }),
    elements: [0, 2, 4, 6]
      .flatMap((i) => [
        [i, i + 2, i + 3],
        [i, i + 3, i + 1],
      ])
      .map((nodes) => ({
        nodes,
        pressureArea: 'reference',
        bottom: -0.004,
        layers: [
          {
            young1: 4600000,
            young2: 1400000,
            poisson12: 0.21,
            shear12: 850000,
            angle: -0.41,
            density: 1450,
            thickness: 0.006,
          },
          {
            young1: 2500000,
            young2: 1800000,
            poisson12: 0.27,
            shear12: 980000,
            angle: 0.83,
            density: 950,
            thickness: 0.012,
          },
        ],
      })),
    edgeLoads: [{ nodes: [8, 9], traction, endTraction }],
  };
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-triangle-shell', options }, 'yaml'),
    'yaml'
  );
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'triangle-shell', options }, 'json'),
    'json'
  );
  if (s.type !== 'sparse-triangle-shell' || d.type !== 'triangle-shell') throw Error('scenario');
  const physical = createTriangleShell({ ...options, loadAssembly: 'consistent' });
  const rows = read('motion');
  expect(rows).toHaveLength(144);
  let discrepancy = 0;
  for (let step = 1; step <= 24; step++) {
    const now = rows.filter((r) => r[3] === step);
    for (const model of [s, d, physical]) {
      model.followerPressure.fill(now[0]![5]!);
      model.edgeScale[0] = now[0]![6]!;
    }
    const tol = { relativeTolerance: 1e-11, absoluteTolerance: 1e-10 };
    stepTriangleShell(d, 0.005, tol);
    stepSparseTriangleShell(s, 0.005, tol);
    stepTriangleShell(physical, 0.005, tol);
    close(s.displacement, d.displacement);
    close(s.velocity, d.velocity, 1e-9);
    close(
      d.displacement.slice(12),
      now.flatMap((r) => r.slice(7, 10)),
      1e-10
    );
    close(
      d.velocity.slice(12),
      now.flatMap((r) => r.slice(10)),
      1e-9
    );
    for (const i of d.free)
      discrepancy = Math.max(discrepancy, Math.abs(d.displacement[i]! - physical.displacement[i]!));
  }
  expect(discrepancy).toBeCloseTo(0.00173995513359, 10);
}, 30000);
