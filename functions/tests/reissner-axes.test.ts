import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as turn,
  quaternionMultiply as compose,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellReferenceFrame,
  spatialShellResponse,
  sparseSpatialShellResponse,
  spatialShellPressure,
  stepSparseSpatialShell,
  stepSpatialShell,
  setSpatialShellSurfaceScale,
  loadContinuum,
  serializeContinuum,
  type SpatialShellOptions,
  type SpatialShellElement,
} from '../src/index';

const capture = (name: string) =>
  readFileSync(new URL('fixtures/chrono-reissner-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
const axes = capture('axes'),
  cells = capture('cells'),
  actions = capture('actions'),
  motion = capture('pressure');
const ids = [0, 1, 2, 3],
  xyz = [0, 1, 2];
const shapes = [0, 1, 2, 3, 4, 5, 6];
function close(a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-11) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
}
const mat = {
  nodes: ids,
  young: 60000,
  poisson: 0.2,
  thickness: 0.05,
  density: 40,
  formulation: 'reissner',
  shearInterpolation: 'material',
  sectionAxes: 'tangent',
  inertia: 'panel-orthogonal',
} as const;
function panel(
  shape: number,
  element: SpatialShellElement = mat,
  fixed = false
): SpatialShellOptions {
  const nodes = cells
    .filter((row) => row[0] === shape)
    .map((row, i) => ({
      position: row.slice(2, 5),
      fixed: Array<boolean>(6).fill(fixed && (i === 0 || i === 3)),
    }));
  return { nodes, elements: [element] };
}
it('matches native physical section axes, Jacobians and shape gradients at all 56 Gauss and shear stations', () => {
  expect(axes).toHaveLength(56);
  for (const shape of shapes) {
    const s = createSpatialShell(panel(shape));
    for (const row of axes.filter((r) => r[0] === shape)) {
      // Opposite natural coordinates, opposite in-plane directions.
      const f = spatialShellReferenceFrame(s, 0, -row[3]!, -row[4]!);
      if (!row[2]) close([f.jacobian], [row[5]!], 1e-14);
      close(
        f.x,
        xyz.map((i) => -row[6 + 3 * i]!),
        1e-14
      );
      close(
        f.y,
        xyz.map((i) => -row[7 + 3 * i]!),
        1e-14
      );
      close(
        f.z,
        xyz.map((i) => row[8 + 3 * i]!),
        1e-14
      );
      close(
        f.dx,
        ids.map((i) => -row[15 + 2 * i]!),
        1e-14
      );
      close(
        f.dy,
        ids.map((i) => -row[16 + 2 * i]!),
        1e-14
      );
    }
  }
});
it('recovers 28 rotary tensors and compares action of the rest tangent to native K and independent force differences', () => {
  expect(cells).toHaveLength(28);
  expect(actions).toHaveLength(168);
  for (const shape of shapes) {
    const options = panel(shape);
    const s = createSpatialShell(options),
      b = createSparseSpatialShell(options);
    const r = spatialShellResponse(s),
      csr = sparseSpatialShellResponse(b);
    expect(Math.hypot(...r.internal)).toBeLessThan(3e-12);
    close(s.mass, b.mass);
    close(s.rotaryProducts!, b.rotaryProducts!);
    for (const row of cells.filter((r) => r[0] === shape)) {
      const i = row[1]!;
      close(s.mass.slice(6 * i, 6 * i + 3), [row[5]!, row[5]!, row[5]!], 2e-15);
      close(s.mass.slice(6 * i + 3, 6 * i + 6), row.slice(6, 9), 4e-17);
      close(s.rotaryProducts!.slice(3 * i, 3 * i + 3), row.slice(9), 4e-17);
    }
    for (const group of [0, 1]) {
      const dir = Array.from(
        s.mass,
        (_, j) => Number(Math.floor((j % 6) / 3) === group) * ((((13 * j + 7) % 19) - 9) / 10)
      );
      const exact = r.tangent.map((row) => row.reduce((v, x, i) => v + x * dir[i]!, 0));
      close(csr.tangent.matvec(dir), exact);
      for (const row of actions.filter((r) => r[0] === shape)) {
        const i = row[1]!,
          k = exact[i]!,
          native = row[2 + 2 * group]!,
          difference = row[3 + 2 * group]!;
        const rotational = group !== 0 || i % 6 >= 3;
        const varying = shape === 1 || shape === 5 || shape === 6;
        const tolerance = varying && rotational ? 0.5 : 1e-10;
        expect(Math.abs(k - native)).toBeLessThan(tolerance);
        expect(Math.abs(k - difference)).toBeLessThan(tolerance + 2e-6);
      }
    }
  }
});
it('differentiates rotating orthotropic sections and preserves stress-free rigid transformations', () => {
  const ply = {
    thickness: 0.025,
    density: 40,
    young1: 60000,
    young2: 25000,
    poisson12: 0.21,
    shear12: 9000,
    shear13: 6000,
    shear23: 11000,
  };
  const s = createSpatialShell(
    panel(5, {
      nodes: ids,
      formulation: 'reissner',
      sectionAxes: 'tangent',
      shearInterpolation: 'material',
      layers: [
        { ...ply, angle: 0.7 },
        { ...ply, angle: -0.35 },
      ],
    })
  );
  const Q = turn([0, 0.6, 0.8], 2.7);
  for (const i of ids) {
    const rest = Array.from(s.rest.slice(3 * i, 3 * i + 3));
    s.displacement.set(
      rotate(Q, rest).map((x, k) => x - rest[k]! + k - 0.5),
      3 * i
    );
    s.rotation.set(Q, 4 * i);
  }
  const rigid = spatialShellResponse(s);
  expect(Math.hypot(...rigid.internal)).toBeLessThan(8e-12);
  expect(rigid.elastic).toBeLessThan(1e-23);
  for (const i of ids) {
    s.displacement[3 * i + 2]! += 0.017 * (i % 2 ? 1 : -1);
    const q = compose(turn([0.6, 0.8, 0], i * 0.08 - 0.07), Q);
    s.rotation.set(
      q.map((x) => (i % 2 ? -x : x)),
      4 * i
    );
  }
  const base = spatialShellResponse(s);
  expect(base.elastic).toBeGreaterThan(0.1);
  for (let k = 0; k < 24; k++) {
    const j = Math.floor(k / 6),
      d = k % 6;
    function trial(h: number) {
      const u = s.displacement.slice(),
        q = s.rotation.slice();
      if (d < 3) u[3 * j + d]! += h;
      else
        q.set(
          compose(
            turn(
              xyz.map((i) => Number(i === d - 3)),
              h
            ),
            Array.from(q.slice(4 * j, 4 * j + 4))
          ),
          4 * j
        );
      return spatialShellResponse(s, u, q);
    }
    const h = 1e-6,
      plus = trial(h),
      minus = trial(-h);
    expect(Math.abs((plus.elastic - minus.elastic) / (2 * h) - base.internal[k]!)).toBeLessThan(
      2e-7
    );
    close(
      plus.internal.map((x, i) => (x - minus.internal[i]!) / (2 * h)),
      base.tangent.map((row) => row[k]!),
      2e-6
    );
  }
});
it('keeps first-edge and skew-cell options independent and pressure invariant', () => {
  const base = panel(1, { ...mat, sectionAxes: 'edge', inertia: 'panel' });
  const current = createSpatialShell(base);
  const tangent = createSpatialShell(panel(1, { ...mat, inertia: 'panel' }));
  const cell = createSpatialShell(panel(1, { ...mat, sectionAxes: 'edge' }));
  const both = createSpatialShell(panel(1));
  expect(current.mass).toEqual(tangent.mass);
  expect(cell.mass).toEqual(both.mass);
  expect(Math.abs(current.rotaryProducts![0]! - cell.rotaryProducts![0]!)).toBeGreaterThan(1e-4);
  const u = both.displacement;
  u.set([0.03, 0.02, -0.08], 6);
  const response = spatialShellResponse(current, u);
  close(response.internal, spatialShellResponse(cell, u).internal);
  const mapped = spatialShellResponse(tangent, u);
  close(mapped.internal, spatialShellResponse(both, u).internal);
  const change = mapped.internal.map((x, i) => x - response.internal[i]!);
  expect(Math.hypot(...change)).toBeGreaterThan(0.1);
  for (const f of [current, tangent, cell, both]) f.pressure[0] = 8;
  close(spatialShellPressure(current, u), spatialShellPressure(both, u));
  const a = spatialShellReferenceFrame(current, 0),
    b = spatialShellReferenceFrame(tangent, 0);
  expect(Math.abs(a.x[1]! - b.x[1]!)).toBeGreaterThan(0.02);
  a.x[0] = 0;
  expect(spatialShellReferenceFrame(current, 0).x[0]).toBeGreaterThan(0.99);
  const { sectionAxes: _axes, ...original } = mat;
  const legacy = createSpatialShell(panel(1, { ...original, inertia: 'panel' }));
  close(legacy.mass, current.mass);
  close(spatialShellResponse(legacy, u).internal, response.internal);
});
for (const mode of [1, 3]) {
  it(
    mode === 1
      ? 'tracks native pressure, release and reversal on a skewed trapezoid'
      : 'tracks native hydrostatic head on a skewed trapezoid',
    () => {
      const load =
        mode === 1
          ? { pressure: 8 }
          : { hydrostatic: { density: 2.5, gravity: [0, -10, 0], point: [0, 0.23, 0] } };
      const options = {
        ...panel(1, mat, true),
        surfaceLoads: [
          { element: 0, convention: 'chrono-10' as const, order: 4 as const, ...load },
        ],
      };
      const format = mode === 1 ? 'yaml' : 'json';
      const decoded = loadContinuum(
        serializeContinuum(
          { version: 1, type: mode === 1 ? 'sparse-spatial-shell' : 'spatial-shell', options },
          format
        ),
        format
      );
      if (decoded.type !== 'spatial-shell' && decoded.type !== 'sparse-spatial-shell')
        throw Error(decoded.type);
      const s = decoded;
      const rows = motion.filter((row) => row[0] === mode);
      expect(rows).toHaveLength(24);
      for (const row of rows) {
        const opts = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 };
        setSpatialShellSurfaceScale(s, 0, row[2]!);
        if (s.type === 'spatial-shell') stepSpatialShell(s, 0.002, opts);
        else
          stepSparseSpatialShell(s, 0.002, {
            ...opts,
            linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 },
          });
        close(
          xyz.map((j) => s.rest[6 + j]! + s.displacement[6 + j]!),
          row.slice(3, 6),
          mode === 1 ? 9e-9 : 3e-10
        );
        close(s.velocity.slice(12, 15), row.slice(6, 9), mode === 1 ? 5e-7 : 2e-8);
        close(s.rotation.slice(8, 12), row.slice(9, 13), mode === 1 ? 3e-8 : 2e-9);
        close(s.velocity.slice(15, 18), row.slice(13, 16), mode === 1 ? 7e-6 : 3e-7);
      }
    },
    30000
  );
}
it('rejects invalid reference coordinates and incompatible panel choices', () => {
  const s = createSpatialShell(panel(0));
  for (const [i, x, y] of [
    [1, 0, 0],
    [0, NaN, 0],
    [0, 0, 1.001],
  ] as const)
    expect(() => spatialShellReferenceFrame(s, i, x, y)).toThrow();
  const flat = { nodes: ids, young: 60000, poisson: 0.2, thickness: 0.05, density: 40 };
  expect(() => spatialShellReferenceFrame(createSpatialShell(panel(0, flat)), 0)).toThrow();
  for (const element of [
    { ...flat, sectionAxes: 'tangent' },
    { ...flat, inertia: 'panel-orthogonal' },
    { ...mat, sectionAxes: 'auto' },
  ])
    expect(() => createSpatialShell(panel(0, element as SpatialShellElement))).toThrow();
});
