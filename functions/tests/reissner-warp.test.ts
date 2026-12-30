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
  spatialShellReferenceFrame,
  spatialShellPressure,
  solveSpatialShell,
  solveSparseSpatialShell,
  stepSpatialShell,
  stepSparseSpatialShell,
  loadContinuum,
  serializeContinuum,
  type SpatialShellElement,
  type SpatialShellOptions,
} from '../src/index';

const capture = (suffix: string) =>
  readFileSync(new URL('fixtures/chrono-reissner-warp' + suffix + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((v) => v.split(',').map(Number));
const poses = capture(''),
  motion = capture('-motion'),
  bases = capture('-basis'),
  mass = capture('-mass');
const ids = [0, 1, 2, 3],
  xyz = [0, 1, 2];
const native = {
  nodes: ids,
  young: 60000,
  poisson: 0.2,
  thickness: 0.05,
  density: 40,
  formulation: 'reissner',
  shearInterpolation: 'material',
  sectionAxes: 'tangent',
  inertia: 'panel-orthogonal',
  rotationInterpolation: 'chrono-10',
} as const;
function rows(id: number, k: number) {
  return poses.filter((v) => v[0] === id && v[1] === k);
}
function panel(
  id: number,
  element: SpatialShellElement = native,
  fixed = false
): SpatialShellOptions {
  return {
    nodes: rows(id, 0).map((v, i) => ({
      position: v.slice(3, 6),
      fixed: Array<boolean>(6).fill(fixed && (i === 0 || i === 3)),
    })),
    elements: [element],
  };
}
function close(a: ArrayLike<number>, b: ArrayLike<number>, eps = 1e-11) {
  expect(a.length).toBe(b.length);
  expect(Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)))).toBeLessThan(eps);
}
it('uses actual warped normals, areas, gradients and full native rotary tensors at the correct stations', () => {
  expect(bases.length).toBe(56);
  expect(mass.length).toBe(28);
  for (let id = 0; id < 7; id++) {
    const s = createSpatialShell(panel(id));
    for (const v of bases.filter((r) => r[0] === id)) {
      const f = spatialShellReferenceFrame(s, 0, -v[3]!, -v[4]!);
      if (!v[2]) close([f.jacobian], [v[5]!], 2e-15);
      // Both natural directions and tangent axes are reversed in the reference client.
      close(
        f.x,
        xyz.map((j) => -v[6 + 3 * j]!),
        3e-15
      );
      close(
        f.y,
        xyz.map((j) => -v[7 + 3 * j]!),
        3e-15
      );
      close(
        f.z,
        xyz.map((j) => v[8 + 3 * j]!),
        3e-15
      );
      close(
        f.dx,
        ids.map((j) => -v[15 + 2 * j]!),
        4e-15
      );
      close(
        f.dy,
        ids.map((j) => -v[16 + 2 * j]!),
        4e-15
      );
    }
    for (const v of mass.filter((r) => r[0] === id)) {
      const i = v[1]!;
      close(
        s.mass.slice(6 * i, 6 * i + 3),
        xyz.map(() => v[2]!),
        2e-15
      );
      close(s.mass.slice(6 * i + 3, 6 * i + 6), v.slice(3, 6), 1e-16);
      close(s.rotaryProducts!.slice(3 * i, 3 * i + 3), v.slice(6), 1e-16);
    }
  }
});
it('recovers Chrono forces on warped elements and isolates the nonobjective native rigid motion', () => {
  expect(poses.length).toBe(224);
  let artifact = 0;
  for (let id = 0; id < 7; id++) {
    const s = createSpatialShell(panel(id));
    for (let k = 0; k < 8; k++) {
      const group = rows(id, k);
      for (const v of group) {
        const i = v[2]!;
        s.displacement.set(
          v.slice(3, 6).map((x, j) => x - s.rest[3 * i + j]!),
          3 * i
        );
        s.rotation.set(v.slice(6, 10), 4 * i);
      }
      const p = spatialShellResponse(s);
      close(
        p.internal,
        group.flatMap((v) => v.slice(10, 16)),
        2e-10
      );
      if (k === 1) artifact = Math.max(artifact, ...p.internal.map(Math.abs));
    }
  }
  expect(artifact).toBeGreaterThan(0.51);
  expect(artifact).toBeLessThan(0.52);
}, 30000);
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const a = 0.7,
  b = 0.4,
  c = 0.16;
const saddle = corners.map(([r, t]) => ({ position: [a * r, b * t, c * r * t] }));
for (const method of ['normalized', 'logarithmic'] as const) {
  it('integrates a saddle under dilation and a rigid turn with ' + method + ' rotations', () => {
    const element = {
      ...native,
      rotationInterpolation: method,
      shearInterpolation: 'covariant' as const,
      pressure: 3,
    };
    const s = createSpatialShell({ nodes: saddle, elements: [element] });
    const r = 0.57,
      t = -0.21,
      f = spatialShellReferenceFrame(s, 0, r, t);
    const normal = [-b * c * t, -a * c * r, a * b],
      J = Math.hypot(...normal);
    close([f.jacobian], [J]);
    close(
      f.z,
      normal.map((v) => v / J)
    );
    for (const [grad, axis] of [
      [f.dx, f.x],
      [f.dy, f.y],
    ] as const)
      close(
        xyz.map((j) => saddle.reduce((sum, n, i) => sum + n.position[j]! * grad[i]!, 0)),
        axis
      );
    const q = turn([0, 0.6, 0.8], 2.3);
    for (const stretch of [1, 1.012]) {
      for (const [i, { position: x }] of saddle.entries()) {
        s.displacement.set(
          rotate(q, x).map((v, j) => stretch * v - x[j]! + 0.3 * j),
          3 * i
        );
        s.rotation.set(
          q.map((v) => (i % 2 ? v : -v)),
          4 * i
        );
      }
      const p = spatialShellResponse(s, undefined, undefined, r, t),
        g = p.elements[0]!.reissner!;
      if (stretch === 1) expect(Math.hypot(...p.internal)).toBeLessThan(1e-11);
      close(g.strainU, [stretch - 1, 0, 0]);
      close(g.strainV, [0, stretch - 1, 0]);
      close([...g.curvatureU, ...g.curvatureV], [0, 0, 0, 0, 0, 0]);
      const pressure = spatialShellPressure(s);
      close(
        xyz.map((j) => ids.reduce((sum, i) => sum + pressure[6 * i + j]!, 0)),
        rotate(q, [0, 0, 4 * a * b * stretch ** 2 * 3])
      );
    }
  });
  it(
    'differentiates a warped orthotropic laminate with ' + method + ' rotations and mixed signs',
    () => {
      const ply = {
        thickness: 0.01,
        young1: 60000,
        young2: 25000,
        poisson12: 0.2,
        shear12: 8000,
        shear13: 6500,
        shear23: 9500,
        density: 40,
      };
      const s = createSpatialShell(
        panel(5, {
          nodes: ids,
          formulation: 'reissner',
          sectionAxes: 'tangent',
          rotationInterpolation: method,
          shearInterpolation: 'material',
          layers: [
            { ...ply, angle: 0.3 },
            { ...ply, angle: -0.7 },
          ],
        })
      );
      const dir = Array.from(s.mass, (_, i) => (((i * 11 + 4) % 19) - 9) / 13);
      function response(h: number) {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        for (const i of ids) {
          u.set(
            xyz.map((j) => 0.005 * (i - j) + h * dir[6 * i + j]!),
            3 * i
          );
          const d = dir.slice(6 * i + 3, 6 * i + 6),
            n = Math.hypot(...d);
          const o = compose(
            turn(
              d.map((v) => v / n),
              h * n
            ),
            turn([0.8, 0.6, 0], 0.06 * i - 0.11)
          );
          q.set(
            o.map((v) => (i % 2 ? -v : v)),
            4 * i
          );
        }
        return spatialShellResponse(s, u, q);
      }
      const h = 1e-6,
        L = response(-h),
        R = response(h),
        p = response(0);
      const dot = (v: ArrayLike<number>) => dir.reduce((sum, x, i) => sum + v[i]! * x, 0);
      close([(R.elastic - L.elastic) / (2 * h)], [dot(p.internal)], 1e-7);
      close(
        R.internal.map((x, i) => (x - L.internal[i]!) / (2 * h)),
        p.tangent.map(dot),
        1e-6
      );
    }
  );
}
it('balances pressure at a clamped skewed saddle and rejects incompatible reference frames', () => {
  const options = panel(6, { ...native, rotationInterpolation: 'logarithmic', pressure: 1 }, true);
  const s = createSpatialShell(options),
    b = createSparseSpatialShell(options);
  const opts = { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 };
  solveSpatialShell(s, opts);
  solveSparseSpatialShell(b, opts);
  close(s.displacement, b.displacement, 1e-8);
  close(s.rotation, b.rotation, 1e-8);
  const r = spatialShellResponse(s),
    load = spatialShellPressure(s);
  close(r.internal.slice(6, 18), load.slice(6, 18), 1e-8);
  close(sparseSpatialShellResponse(b).internal, r.internal, 2e-8);
  expect(() => createSpatialShell(panel(1, { ...native, sectionAxes: 'edge' }))).toThrow(/tangent/);
  expect(() =>
    createSpatialShell(panel(1, { ...native, directors: ids.map(() => [0, 0, 1]) }))
  ).toThrow(/directors/);
});
for (const id of [1, 6]) {
  it(
    'tracks native warped-panel bending, release and reversal on panel ' + id,
    () => {
      const options = panel(id, native, true),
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
        close(
          xyz.map((j) => s.rest[6 + j]! + s.displacement[6 + j]!),
          row.slice(3, 6),
          1.8e-4
        );
        close(s.velocity.slice(12, 15), row.slice(6, 9), 0.011);
        close(s.rotation.slice(8, 12), row.slice(9, 13), 0.0019);
        close(s.velocity.slice(15, 18), row.slice(13, 16), 0.26);
      }
    },
    30000
  );
}
