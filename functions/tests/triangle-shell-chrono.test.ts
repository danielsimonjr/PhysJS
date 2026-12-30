import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createTriangleShell,
  createSparseTriangleShell,
  triangleShellResponse,
  sparseTriangleShellResponse,
  stepTriangleShell,
  stepSparseTriangleShell,
  loadContinuum,
  serializeContinuum,
  type TriangleShellOptions,
} from '../src/index';

// Captured with Project Chrono 10.0.0 ChElementShellBST. See TRIANGLE_SHELLS.md.
const read = (name: string) =>
  readFileSync(new URL('./fixtures/chrono-bst-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
const fields = read('fields'),
  sections = read('sections');
const sample = (rows: number[][], shape: number, pose: number) =>
  rows.filter((r) => r[0] === shape && r[2] === pose);
function patch(shape: number): TriangleShellOptions {
  const nodes = sample(fields, shape, 0).map((r, i) => ({
    position: r.slice(4, 7),
    ...(shape === 4 && i < 4 && { fixed: [true, true, true] }),
  }));
  const layers = [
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
  ];
  const elements = sample(sections, shape, 0).map((r) => ({
    nodes: r.slice(4, 7),
    layers,
    ...(shape === 4 && { bottom: -0.004 }),
  }));
  return { nodes, elements, formulation: 'chrono-10' };
}
const close = (a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-8) => {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (v, i) => Math.abs(v - b[i]!)))).toBeLessThan(tol);
};
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((s, x, i) => s + x * b[i]!, 0);
it('recovers 10.0.0 BST forces, moments, lumped mass and centered directional derivatives for two curved laminates', () => {
  expect(fields).toHaveLength(96);
  expect(sections).toHaveLength(72);
  for (const shape of [1, 4]) {
    const options = patch(shape);
    const s = createSparseTriangleShell(options),
      d = createTriangleShell(options);
    const du = Array.from(s.rest, (_, i) => Math.cos(0.193 * (i + 1)));
    for (let pose = 0; pose < 6; pose++) {
      const data = sample(fields, shape, pose);
      const u = Float64Array.from(data.flatMap((r) => r.slice(7, 10)));
      const a = sparseTriangleShellResponse(s, u),
        b = triangleShellResponse(d, u);
      close(a.internal, b.internal);
      const y = a.tangent.matvec(du);
      close(
        y,
        b.tangent.map((row) => dot(row, du))
      );
      close(
        a.internal,
        data.flatMap((r) => r.slice(10, 13))
      );
      close(
        du.map((v, i) => v * s.mass[Math.floor(i / 3)]!),
        data.flatMap((r) => r.slice(16, 19)),
        1e-12
      );
      // Centered difference of native forces. Native KRM uses a very short
      // one-sided step so we compare its result separately.
      close(
        y,
        data.flatMap((r) => r.slice(19, 22)),
        5e-5
      );
      close(
        y,
        data.flatMap((r) => r.slice(13, 16)),
        0.1
      );
      for (const r of sample(sections, shape, pose)) {
        const q = a.elements[r[3]!]!;
        close([...q.strain, ...q.curvature, ...q.membrane, ...q.moment, ...q.angles], r.slice(7));
      }
    }
  }
}, 30000);

it('conserves moment and work with the variational force and differentiates both force laws at finite strain', () => {
  for (const formulation of ['variational', 'chrono-10'] as const) {
    const s = createTriangleShell({ ...patch(1), formulation });
    const pose = (i: number) =>
      Float64Array.from(sample(fields, 1, i).flatMap((r) => r.slice(7, 10)));
    const u = pose(3),
      x = s.rest.map((v, i) => v + u[i]!);
    const r = triangleShellResponse(s, u),
      q = triangleShellResponse(s, pose(4));
    expect(r.elastic).toBeCloseTo(q.elastic, 9);
    for (const [i, e] of r.elements.entries()) {
      const rotated = q.elements[i]!;
      close(e.membrane, rotated.membrane);
      close(e.moment, rotated.moment);
    }
    const moment = [0, 0, 0];
    for (let i = 0; i < x.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const b = i + ((j + 1) % 3),
          c = i + ((j + 2) % 3);
        moment[j]! += x[b]! * r.internal[c]! - x[c]! * r.internal[b]!;
      }
    for (const i of u.keys()) {
      const h = 1e-6,
        shift = (a: number) =>
          triangleShellResponse(
            s,
            u.map((v, j) => v + (i === j ? a : 0))
          );
      const p = shift(h),
        m = shift(-h);
      close(
        r.tangent.map((row) => row[i]!),
        p.internal.map((v, j) => (v - m.internal[j]!) / (2 * h)),
        5e-5
      );
      if (formulation === 'variational') {
        expect(Math.abs((p.elastic - m.elastic) / (2 * h) - r.internal[i]!)).toBeLessThan(1e-6);
        close(
          r.tangent[i]!,
          r.tangent.map((row) => row[i]!)
        );
      }
    }
    if (formulation === 'variational') close(moment, [0, 0, 0], 1e-10);
    else expect(Math.hypot(...moment)).toBeGreaterThan(1e-4);
  }
}, 30000);

it('matches a native load reversal with dense JSON and sparse YAML shells', () => {
  const options = patch(4);
  const d = loadContinuum(
    serializeContinuum({ version: 1, type: 'triangle-shell', options }, 'json'),
    'json'
  );
  const s = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-triangle-shell', options }, 'yaml'),
    'yaml'
  );
  if (d.type !== 'triangle-shell' || s.type !== 'sparse-triangle-shell') throw Error('scenario');
  const rows = read('motion');
  expect(rows).toHaveLength(192);
  const tol = { relativeTolerance: 1e-11, absoluteTolerance: 1e-10 };
  for (let step = 1; step <= 32; step++) {
    const nodes = sample(rows, 4, step);
    expect(nodes).toHaveLength(6);
    for (const r of nodes) d.load.set(r.slice(4, 7), 3 * r[3]!);
    s.load.set(d.load);
    stepTriangleShell(d, 0.005, tol);
    stepSparseTriangleShell(s, 0.005, tol);
    close(d.displacement, s.displacement, 1e-11);
    close(d.velocity, s.velocity, 1e-9);
    close(
      d.displacement.slice(12),
      nodes.flatMap((r) => r.slice(7, 10)),
      1e-10
    );
    close(
      d.velocity.slice(12),
      nodes.flatMap((r) => r.slice(10)),
      1e-8
    );
  }
}, 30000);
