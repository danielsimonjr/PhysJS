import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as turn,
  quaternionMultiply,
  quaternionRotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellPressure,
  spatialShellSurfaceResponse,
  sparseSpatialShellSurfaceResponse,
  setSpatialShellSurfaceScale,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SparseSpatialShell,
  type SpatialShellOptions,
  type SpatialShellSurfaceLoad,
} from '../src/index';

type Model = SpatialShell | SparseSpatialShell;
type Field = SpatialShellSurfaceLoad;
type V = number[];
const ids = [0, 1, 2, 3],
  xyz = [0, 1, 2];
const add = (a: V, b: V) => a.map((x, i) => x + b[i]!);
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]!);
const cross = (a: V, b: V) =>
  xyz.map((i) => a[(i + 1) % 3]! * b[(i + 2) % 3]! - a[(i + 2) % 3]! * b[(i + 1) % 3]!);
const take = (a: Float64Array | number[], i: number) => Array.from(a.slice(i, i + 3));
function close(a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-10) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
}
const opts = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 },
  sparse = { ...opts, linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 } };
const hydro = (y = 0.23) => ({ density: 2.5, point: [0, y, 0], gravity: [0, -10, 0] });
const unit = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];
const trapezoid = [
  [0, 0, 0],
  [1.05, 0.03, 0],
  [0.91, 0.66, 0],
  [-0.04, 0.56, 0],
];
function panel(
  surfaceLoads: Field[],
  vertices = unit,
  fixed = false,
  reissner = false
): SpatialShellOptions {
  return {
    nodes: vertices.map((position, i) => ({
      position,
      fixed: Array<boolean>(6).fill(fixed && (i === 0 || i === 3)),
    })),
    elements: [
      {
        nodes: ids,
        thickness: 0.05,
        density: 40,
        young: 60000,
        poisson: 0.2,
        ...(reissner && {
          formulation: 'reissner',
          inertia: 'panel',
          shearInterpolation: 'material',
        }),
      },
    ],
    surfaceLoads,
  };
}
function resultant(s: Model, a: Float64Array) {
  const corners = Array.from({ length: a.length / 6 }, (_, i) => i);
  const force = corners.map((i) => take(a, 6 * i)).reduce(add);
  const moment = corners
    .map((i) =>
      add(
        take(a, 6 * i + 3),
        cross(add(take(s.rest, 3 * i), take(s.displacement, 3 * i)), take(a, 6 * i))
      )
    )
    .reduce(add);
  return [...force, ...moment];
}
it('integrates exact triangular pressure and center of pressure even below the first Gauss point', () => {
  for (const H of [-0.1, 1e-5, 0.23, 1, 2]) {
    const s = createSpatialShell(panel([{ element: 0, hydrostatic: hydro(H) }]));
    const r = spatialShellSurfaceResponse(s);
    const d = Math.max(0, Math.min(1, H));
    const F = 25 * (H * d - (d * d) / 2),
      M = 25 * ((H * d * d) / 2 - d ** 3 / 3);
    expect(r.wetArea[0]).toBeCloseTo(d, 13);
    close(resultant(s, r.force), [0, 0, F, M, -F / 2, 0], Math.max(1e-20, F * 1e-11));
    const slope = ids.reduce(
      (a, i) => a + ids.reduce((b, j) => b + r.tangent[6 * i + 2]![6 * j + 1]!, 0),
      0
    );
    expect(slope).toBeCloseTo(-25 * d, 11);
    setSpatialShellSurfaceScale(s, 0, -1);
    close(
      spatialShellSurfaceResponse(s).force,
      r.force.map((x) => -x)
    );
  }
  const s = createSpatialShell(
    panel([{ element: 0, hydrostatic: { ...hydro(1e-5), integration: 'gauss' } }])
  );
  expect(Math.hypot(...spatialShellSurfaceResponse(s).force)).toBe(0);
});
it('resolves both wet regions of a saddle and integrates a hyperbolic shoreline', () => {
  const k = 25,
    a = 0.4;
  const s = createSpatialShell(
    panel([{ element: 0, hydrostatic: { density: k, gravity: [0, 0, -1], point: [0, 0, 0] } }])
  );
  ids.forEach((i) => (s.displacement[3 * i + 2] = i % 2 ? -a : a));
  const r = spatialShellSurfaceResponse(s);
  // z=a*r*s on [-1,1]^2. Exactly two opposite quadrants have positive head.
  expect(resultant(s, r.force)[2]).toBeCloseTo((k * a) / 8, 12);
  // z=x*y-b on [0,1]^2. Integrate k(b-xy) up to min(1,b/x).
  for (const b of [0.04, 0.5, 0.999]) {
    ids.forEach((i) => (s.displacement[3 * i + 2] = (i === 2 ? 1 : 0) - b));
    const F = resultant(s, spatialShellSurfaceResponse(s).force);
    expect(F[2]).toBeCloseTo(k * b * b * (0.75 - 0.5 * Math.log(b)), 11);
    expect(F[0]).toBeCloseTo(F[1]!, 11);
  }
});
it('recovers buoyancy, its center of action, and pressure-volume work on a sheared closed shell', () => {
  const vertices = [...unit, ...unit.map(([x, y]) => [x!, y!, 1])];
  const faces = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ];
  const H = 0.37,
    p = 14;
  const s = createSpatialShell({
    nodes: vertices.map((position) => ({ position })),
    elements: faces.map((nodes) => ({
      nodes,
      thickness: 0.05,
      density: 40,
      young: 60000,
      poisson: 0.2,
    })),
    surfaceLoads: [
      ...faces.map((_, element) => ({ element, hydrostatic: hydro(H), scale: -1 })),
      ...faces.map((_, element) => ({ element, pressure: p, scale: 0 })),
    ],
  });
  for (const [i, v] of vertices.entries()) {
    const [x, y, z] = v as [number, number, number];
    s.displacement.set([0.2 * x + 0.2 * y, -0.2 * y, -0.1 * z - 0.1 * y], 3 * i);
  }
  const water = spatialShellSurfaceResponse(s);
  const force = [0, 25 * 1.2 * 0.9 * H, 0],
    center = [0.6 + (0.2 * H) / 1.6, H / 2, 0.45 - (0.1 * H) / 1.6];
  close(resultant(s, water.force), [...force, ...cross(center, force)]);
  // A closed surface in a fixed pressure field has a volume potential.
  for (const [i, row] of water.tangent.entries())
    close(
      row,
      water.tangent.map((r) => r[i]!)
    );
  for (let i = 0; i < 12; i++) setSpatialShellSurfaceScale(s, i, Number(i >= 6));
  const gas = spatialShellSurfaceResponse(s);
  close(resultant(s, gas.force), [0, 0, 0, 0, 0, 0]);
  const work = vertices.reduce(
    (sum, _, i) =>
      sum +
      xyz.reduce(
        (a, j) => a + gas.force[6 * i + j]! * (s.rest[3 * i + j]! + s.displacement[3 * i + j]!),
        0
      ),
    0
  );
  expect(work).toBeCloseTo(3 * p * 1.2 * 0.8 * 0.9, 11);
});
it('preserves total force and moment through a moving material face', () => {
  for (const area of ['current', 'reference'] as const) {
    const s = createSpatialShell(
      panel([{ element: 0, zeta: 0.8, traction: [3, 0, 0], couple: [0, 0, 2], area }])
    );
    s.displacement[3] = s.displacement[6] = 1;
    const factor = area === 'current' ? 2 : 1;
    const load = () => resultant(s, spatialShellSurfaceResponse(s).force);
    close(
      load(),
      [3, 0, 0, 0, 0.06, 0.5].map((x) => x * factor)
    );
    // Rotate every director to +Y. The force at the offset acts about Z.
    ids.forEach((i) => s.rotation.set(turn([1, 0, 0], -Math.PI / 2), 4 * i));
    close(
      load(),
      [3, 0, 0, 0, 0, 0.44].map((x) => x * factor)
    );
  }
});
const mixed = {
  pressure: [2, 1, -0.7, 3],
  traction: [
    [0.2, 0.5, 0],
    [0.4, 0.8, 0.7],
    [0.2, 0.1, 0.4],
    [0.2, 0.4, -0.1],
  ],
  couple: [0.05, 0.3, 0.2],
  hydrostatic: hydro(),
};
it('differentiates all face forces and arm moments, including left rotations and the moving waterline', () => {
  for (const field of [
    { element: 0, zeta: 0.8, ...mixed },
    { element: 0, zeta: -1, area: 'reference' as const, ...mixed },
    { element: 0, convention: 'chrono-10' as const, order: 4 as const, ...mixed },
  ]) {
    const options = panel([field], trapezoid, true, true);
    const s = createSpatialShell(options),
      b = createSparseSpatialShell(options);
    for (const i of ids) {
      s.displacement.set([0.03 * i, -0.06 * i, i % 2 ? 0.08 : -0.14], 3 * i);
      s.rotation.set(turn([0, 0.6, 0.8], 0.2 * i - 0.36), 4 * i);
    }
    const base = spatialShellSurfaceResponse(s),
      csr = sparseSpatialShellSurfaceResponse(b, s.displacement, s.rotation);
    close(base.force, csr.force);
    close(base.wetArea, csr.wetArea);
    for (let k = 0; k < 24; k++) {
      const i = Math.floor(k / 6),
        j = k % 6;
      const perturb = (h: number) => {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        if (j < 3) u[3 * i + j]! += h;
        else
          q.set(
            quaternionMultiply(
              turn(
                xyz.map((d) => Number(d === j - 3)),
                h
              ),
              Array.from(q.slice(4 * i, 4 * i + 4))
            ),
            4 * i
          );
        return spatialShellSurfaceResponse(s, u, q).force;
      };
      const h = 1e-6,
        plus = perturb(h),
        minus = perturb(-h);
      const exact = base.tangent.map((r) => r[k]!);
      close(
        exact,
        plus.map((v, l) => (v - minus[l]!) / (2 * h)),
        1e-8
      );
      close(exact, csr.tangent.matvec(Array.from(base.force, (_, l) => Number(k === l))));
    }
  }
});
it('agrees with the original follower pressure on a deformed midsurface and keeps the loads separate', () => {
  const s = createSpatialShell(panel([{ element: 0, pressure: 8 }], trapezoid));
  s.pressure[0] = 8;
  s.displacement.set([0.03, -0.07, 0.31], 6);
  const r = spatialShellSurfaceResponse(s);
  close(r.force, r.projected);
  close(r.force, spatialShellPressure(s));
  setSpatialShellSurfaceScale(s, 0, 0);
  expect(Math.hypot(...spatialShellSurfaceResponse(s).force)).toBe(0);
  close(r.force, spatialShellPressure(s));
});
it('balances distributed reactions, replays both scenarios, and rolls failure back to accepted scales', () => {
  const options = panel([{ element: 0, zeta: 0.6, ...mixed, scale: 0.12 }], unit, true, true);
  const a = createSpatialShell(options);
  solveSpatialShell(a, { ...opts, steps: 3 });
  expect(Math.abs(a.displacement[5]!)).toBeGreaterThan(0.001);
  const load = spatialShellSurfaceResponse(a);
  close(add(resultant(a, a.reaction), resultant(a, load.force)), [0, 0, 0, 0, 0, 0], 2e-9);
  for (const format of ['json', 'yaml'] as const) {
    const b = loadContinuum(
      serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options }, format),
      format
    );
    if (b.type !== 'sparse-spatial-shell') throw Error(b.type);
    solveSparseSpatialShell(b, { ...sparse, steps: 3 });
    close(a.displacement, b.displacement);
    close(a.rotation, b.rotation);
    close(a.reaction, b.reaction);
    setSpatialShellSurfaceScale(b, 0, -0.3);
    expect(() => solveSparseSpatialShell(b, { maxIterations: 1 })).toThrow();
    close(b.surfaceState!.previous, [0.12]);
    close(b.surfaceState!.target, [-0.3]);
    close(a.displacement, b.displacement);
    stepSparseSpatialShell(b, 0.001, sparse);
    close(b.surfaceState!.previous, [-0.3]);
  }
  const before = a.displacement.slice();
  setSpatialShellSurfaceScale(a, 0, 0.55);
  expect(() =>
    stepAdaptive(a, 0.003, {
      maxAttempts: 1,
      relativeTolerance: 1e-13,
      velocityTolerance: 1e-14,
      displacementTolerance: 1e-14,
    })
  ).toThrow();
  expect(a.displacement).toEqual(before);
  close(a.surfaceState!.previous, [0.12]);
  expect(a.time).toBe(0);
  stepAdaptive(a, 0.0005, {
    method: 'backward-euler',
    maxStep: 0.00025,
    velocityTolerance: 2,
    displacementTolerance: 2,
    angularVelocityTolerance: 2,
  });
  close(a.surfaceState!.previous, [0.55]);
  expect(a.time).toBeCloseTo(0.0005, 12);
}, 30000);
it('rejects invalid fields, singular loaded faces and invalid live changes', () => {
  for (const change of [
    { element: 2 },
    { pressure: [1] },
    { pressure: [0, 0, NaN, 1] },
    { zeta: 1.1 },
    { scale: Infinity },
    { order: 6 },
    { traction: [1, 2] },
    { couple: [[1, 2, 3]] },
    { hydrostatic: { ...hydro(), gravity: [0, 0, 0] } },
    { hydrostatic: { ...hydro(), density: 0 } },
    { convention: 'chrono-10' },
    { area: 'reference', hydrostatic: { ...hydro(), integration: 'clipped' } },
    { pressure: undefined },
  ])
    expect(() =>
      createSpatialShell(panel([{ element: 0, pressure: 1, ...change } as Field]))
    ).toThrow();
  const s = createSpatialShell(panel([{ element: 0, pressure: 1 }]));
  expect(() => setSpatialShellSurfaceScale(s, 1, 0)).toThrow();
  expect(() => setSpatialShellSurfaceScale(s, 0, NaN)).toThrow();
  close(s.surfaceState!.target, [1]);
  s.displacement[3] = s.displacement[6] = -1;
  expect(() => spatialShellSurfaceResponse(s)).toThrow();
});

const native = readFileSync(new URL('fixtures/chrono-spatial-surface.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
function reference(shape: number, fixed: number, mode: number) {
  // ChElementShellReissner4 orders its corners (++), (-+), (--), (+-).
  const r = [1, -1, -1, 1],
    t = [1, 1, -1, -1];
  const field =
    mode < 2
      ? { pressure: 8 }
      : mode === 2
        ? {
            pressure: r.map((x, i) => 7 + 2 * x - 1.5 * t[i]! + 3 * x * t[i]!),
            traction: r.map((x, i) => [
              0.6 - 0.4 * x,
              0.8 * t[i]! + 0.2 * x * t[i]!,
              -0.2 + 0.5 * x * t[i]!,
            ]),
          }
        : mode === 3
          ? { hydrostatic: hydro() }
          : {
              couple: r.map((x, i) => [0.3 + 0.1 * x * t[i]!, 0.18 * t[i]!, -0.15 * x]),
            };
  return panel(
    [{ element: 0, ...field, order: mode ? 4 : 1, convention: 'chrono-10' }],
    shape
      ? trapezoid
      : [
          [0, 0, 0],
          [1, 0, 0],
          [1, 0.6, 0],
          [0, 0.6, 0],
        ],
    !!fixed,
    true
  );
}
it('reproduces native Reissner4 ComputeQ and active residuals on a distorted, rotating trapezoid', () => {
  const direct = native.filter((row) => !row[5]);
  expect(direct).toHaveLength(40);
  for (let k = 0; k < direct.length; k += 4) {
    const group = direct.slice(k, k + 4);
    const [shape, fixed, mode] = group[0]!;
    const s = createSpatialShell(reference(shape!, fixed!, mode!));
    for (const row of group) {
      const j = row[4]!;
      s.displacement.set(sub(take(row, 12), take(s.rest, 3 * j)), 3 * j);
      s.rotation.set(row.slice(18, 22), 4 * j);
    }
    const r = spatialShellSurfaceResponse(s);
    for (const row of group) {
      const j = row[4]!;
      for (const [result, offset] of [
        [r.projected, 25],
        [r.force, 31],
      ] as const) {
        close(take(result, 6 * j), take(row, offset), 2e-14);
        close(
          take(result, 6 * j + 3),
          quaternionRotate(row.slice(18, 22), take(row, offset + 3)),
          2e-14
        );
      }
    }
  }
});
for (const shape of [0, 1]) {
  it(
    shape
      ? 'quantifies the native trapezoid transient difference under pressure'
      : 'tracks the native rectangular hydrostatic load, release and reversal',
    () => {
      const options = reference(shape, 1, shape ? 1 : 3);
      const s = shape ? createSpatialShell(options) : createSparseSpatialShell(options);
      const rows = native.filter((row) => row[5] && row[0] === shape);
      expect(rows).toHaveLength(shape ? 16 : 96);
      for (let i = 0; i < rows.length; i += 4) {
        const group = rows.slice(i, i + 4);
        const h = group[0]![5]!,
          scale = group[0]![6]!;
        setSpatialShellSurfaceScale(s, 0, scale);
        if (s.type === 'spatial-shell') stepSpatialShell(s, h, opts);
        else stepSparseSpatialShell(s, h, sparse);
        for (const row of group) {
          const j = row[4]!;
          close(
            add(take(s.rest, 3 * j), take(s.displacement, 3 * j)),
            take(row, 12),
            shape ? 6e-8 : 5e-11
          );
          close(take(s.velocity, 6 * j), take(row, 15), shape ? 2e-5 : 4e-9);
          close(s.rotation.slice(4 * j, 4 * j + 4), row.slice(18, 22), shape ? 3e-6 : 9e-10);
          close(take(s.velocity, 6 * j + 3), take(row, 22), shape ? 0.0016 : 8e-8);
        }
      }
    },
    30000
  );
}
