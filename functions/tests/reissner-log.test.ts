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
  spatialShellResponse,
  sparseSpatialShellResponse,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SparseSpatialShell,
  type SpatialShellElement,
  type SpatialShellOptions,
} from '../src/index';

const capture = (suffix: string) =>
  readFileSync(new URL('fixtures/chrono-reissner-log' + suffix + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((v) => v.split(',').map(Number));
const poses = capture(''),
  motion = capture('-motion');
type Rotation = NonNullable<SpatialShellElement['rotationInterpolation']>;
const ids = [0, 1, 2, 3],
  xyz = [0, 1, 2];
function rows(id: number, k: number) {
  return poses.filter((v) => v[0] === id && v[1] === k);
}
function panel(id: number, rotationInterpolation: Rotation, fixed = false): SpatialShellOptions {
  return {
    nodes: rows(id, 0).map((v, i) => ({
      position: v.slice(3, 6),
      fixed: Array<boolean>(6).fill(fixed && (i === 0 || i === 3)),
    })),
    elements: [
      {
        nodes: ids,
        young: 60000,
        poisson: 0.2,
        thickness: 0.05,
        density: 40,
        formulation: 'reissner',
        shearInterpolation: 'material',
        sectionAxes: 'tangent',
        inertia: 'panel-orthogonal',
        rotationInterpolation,
      },
    ],
  };
}
function pose(s: SpatialShell | SparseSpatialShell, id: number, k: number) {
  const group = rows(id, k);
  for (const v of group) {
    const i = v[2]!;
    s.displacement.set(
      v.slice(3, 6).map((x, j) => x - s.rest[3 * i + j]!),
      3 * i
    );
    s.rotation.set(v.slice(6, 10), 4 * i);
  }
  return group.flatMap((v) => v.slice(10, 16));
}
function close(a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-11) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
}
it('replays native finite-rotation force and world moment on seven panels, including reordered and inclined elements', () => {
  expect(poses.length).toBe(224);
  let spurious = 0;
  for (let id = 0; id < 7; id++) {
    const s = createSpatialShell(panel(id, 'chrono-10'));
    for (let k = 0; k < 8; k++) {
      const native = pose(s, id, k);
      const r = spatialShellResponse(s);
      close(r.internal, native, 1e-10);
      if (k === 1) spurious = Math.max(spurious, ...r.internal.map(Math.abs));
    }
  }
  // A prescribed rigid motion exposes the limitation of the native chart.
  expect(spurious).toBeGreaterThan(9e-5);
  expect(spurious).toBeLessThan(1e-4);
}, 30000);
it('keeps the physical logarithmic element objective, sign independent and stress free in rigid motion', () => {
  const s = createSpatialShell(panel(5, 'logarithmic'));
  pose(s, 5, 2);
  const a = spatialShellResponse(s);
  const q = turn([0, 0.6, 0.8], 2.7);
  for (const n of ids) {
    const x = xyz.map((i) => s.rest[3 * n + i]! + s.displacement[3 * n + i]!);
    s.displacement.set(
      rotate(q, x).map((v, i) => v - s.rest[3 * n + i]! + 0.3 * i),
      3 * n
    );
    const o = compose(q, Array.from(s.rotation.slice(4 * n, 4 * n + 4)));
    s.rotation.set(
      o.map((v) => (n % 2 ? -v : v)),
      4 * n
    );
  }
  const b = spatialShellResponse(s);
  close([b.elastic], [a.elastic]);
  for (let k = 0; k < 24; k += 3)
    close(b.internal.slice(k, k + 3), rotate(q, Array.from(a.internal.slice(k, k + 3))));
  for (let id = 0; id < 7; id++) {
    const m = createSpatialShell(panel(id, 'logarithmic'));
    pose(m, id, 1);
    const r = spatialShellResponse(m);
    expect(Math.hypot(...r.internal)).toBeLessThan(1e-11);
    expect(Math.abs(r.elastic)).toBeLessThan(1e-23);
  }
});
for (const method of ['logarithmic', 'chrono-10'] as const) {
  it(
    'differentiates ' + method + ' virtual work through rotations and the moving average',
    () => {
      const options = panel(5, method),
        s = createSpatialShell(options),
        b = createSparseSpatialShell(options);
      pose(s, 5, 5);
      pose(b, 5, 5);
      const p = spatialShellResponse(s),
        sparse = sparseSpatialShellResponse(b);
      close(p.internal, sparse.internal);
      let defect = 0;
      for (let k = 0; k < 24; k++) {
        const a = Math.floor(k / 6),
          d = k % 6;
        function trial(h: number) {
          const u = s.displacement.slice(),
            q = s.rotation.slice();
          if (d < 3) u[3 * a + d]! += h;
          else
            q.set(
              compose(
                turn(
                  xyz.map((j) => Number(d === j + 3)),
                  h
                ),
                Array.from(q.slice(4 * a, 4 * a + 4))
              ),
              4 * a
            );
          return spatialShellResponse(s, u, q);
        }
        const h = 1e-6,
          L = trial(-h),
          R = trial(h),
          column = p.tangent.map((row) => row[k]!);
        close(column, sparse.tangent.matvec(Array.from(s.mass, (_, j) => Number(j === k))));
        close(
          column,
          R.internal.map((x, i) => (x - L.internal[i]!) / (2 * h)),
          4e-6
        );
        defect = Math.max(defect, Math.abs((R.elastic - L.elastic) / (2 * h) - p.internal[k]!));
      }
      if (method === 'logarithmic') expect(defect).toBeLessThan(5e-7);
      else expect(defect).toBeGreaterThan(0.001);
    },
    30000
  );
  it(
    'solves a follower torque with ' + method + ' and rolls back a failed step',
    () => {
      const options = panel(1, method, true),
        s = createSpatialShell(options),
        b = createSparseSpatialShell(options);
      for (const t of [s, b]) {
        t.localTorque.set([0.03, 0.01, 0.02], 6);
        t.load[8] = 0.1;
      }
      const controls = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
      const linear = { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 };
      solveSpatialShell(s, controls);
      solveSparseSpatialShell(b, { ...controls, linear });
      expect(Math.hypot(...s.rotation.slice(9, 12))).toBeGreaterThan(0.001);
      close(s.displacement, b.displacement, 1e-9);
      close(s.rotation, b.rotation, 1e-9);
      const u = b.displacement.slice(),
        q = b.rotation.slice(),
        v = b.velocity.slice();
      b.localTorque[6] = 25;
      expect(() =>
        stepSparseSpatialShell(b, 0.01, { ...controls, maxIterations: 1, linear })
      ).toThrow();
      close(b.displacement, u);
      close(b.rotation, q);
      close(b.velocity, v);
    },
    30000
  );
}
it('rejects an ambiguous relative half-turn and an incompatible interpolation', () => {
  const options = panel(0, 'logarithmic');
  const s = createSpatialShell(options);
  for (const i of [1, 2])
    s.rotation.set(turn([0, 0, 1], (i === 1 ? 1 : -1) * (Math.PI / 2 - 1e-8)), 4 * i);
  expect(() => spatialShellResponse(s)).toThrow(/half-turn/);
  const element = options.elements[0]!;
  expect(() =>
    createSpatialShell({
      ...options,
      elements: [{ ...element, rotationInterpolation: 'bad' as Rotation }],
    })
  ).toThrow(/rotation interpolation/);
  expect(() =>
    createSpatialShell({
      ...options,
      elements: [
        {
          nodes: ids,
          young: 60000,
          poisson: 0.2,
          thickness: 0.05,
          density: 40,
          rotationInterpolation: 'chrono-10',
        },
      ],
    })
  ).toThrow(/rotation interpolation/);
});
for (const id of [1, 6]) {
  it(
    'tracks reversal of tip forces and local couples on native panel ' + id,
    () => {
      const options = panel(id, 'chrono-10', true),
        format = id === 1 ? 'json' : 'yaml';
      const s = loadContinuum(
        serializeContinuum(
          { version: 1, type: id === 1 ? 'spatial-shell' : 'sparse-spatial-shell', options },
          format
        ),
        format
      );
      if (s.type !== 'spatial-shell' && s.type !== 'sparse-spatial-shell') throw Error(s.type);
      const trajectory = motion.filter((v) => v[0] === id);
      expect(trajectory.length).toBe(32);
      let peak = 0;
      for (const row of trajectory) {
        const scaled = (v: number[]) => v.map((x) => row[2]! * x);
        s.load.set(scaled([-12, 5, 35]), 6);
        s.load.set(scaled([14, -5, 15]), 12);
        s.localTorque.set(scaled([2, -1, 0.6, -0.7, -1.5, -0.8]), 3);
        const opts = { absoluteTolerance: 1e-10, relativeTolerance: 1e-11 };
        if (s.type === 'spatial-shell') stepSpatialShell(s, 0.002, opts);
        else
          stepSparseSpatialShell(s, 0.002, {
            ...opts,
            linear: { absoluteTolerance: 1e-14, relativeTolerance: 1e-12 },
          });
        peak = Math.max(peak, Math.abs(s.displacement[8]!));
        close(
          xyz.map((j) => s.rest[6 + j]! + s.displacement[6 + j]!),
          row.slice(3, 6),
          3.1e-4
        );
        close(s.velocity.slice(12, 15), row.slice(6, 9), 0.011);
        close(s.rotation.slice(8, 12), row.slice(9, 13), 0.0019);
        close(s.velocity.slice(15, 18), row.slice(13, 16), 0.32);
      }
      expect(peak).toBeGreaterThan(0.02);
    },
    30000
  );
}
