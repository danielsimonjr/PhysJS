import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
} from '../src/continuum';

const points = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];
const material = { density: 40, young: 1e5, poisson: 0.25, thickness: 0.1 };
const mesh = {
  nodes: [0, 0.1].flatMap((z) => points.map((v) => ({ position: [...v, z] }))),
  elements: [
    { nodes: [0, 1, 2, 3], ...material },
    { nodes: [4, 5, 6, 7], ...material },
  ],
  interfaces: [
    {
      lower: 0,
      upper: 1,
      normalStiffness: 20000,
      shearStiffness: 10000,
      strength: 100,
      fractureEnergy: 1,
      initialDamage: 1,
      sliding: { friction: 0.25, memory: 'one-step' as const },
    },
  ],
};
const rows = readFileSync(new URL('fixtures/chrono-shell-sliding.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));

// Chrono 10.0.0 FEA node cloud against a fixed Bullet box. Compare the first
// contact increment from zero slip. See SHELL_SLIDING.md for the capture.
it('matches active points, resultant forces and moment transfer in 72 independent SMC cases', () => {
  expect(rows.length).toBe(72);
  let force = 0,
    moment = 0,
    shifted = 0,
    impulse = 0;
  const d = createSpatialShell(mesh),
    s = createSparseSpatialShell(mesh);
  for (const [id, row] of rows.entries()) {
    expect(row.length).toBe(16);
    expect(row[0]).toBe(id);
    const x = row[1]!,
      y = row[2]!,
      gap = row[3]!,
      dx = row[4]!,
      dy = row[5]!;
    const u = new Float64Array(d.rest.length);
    for (let i = 4; i < 8; i++) {
      for (const m of [d, s]) m.displacement.set([x - dx, y - dy, gap], 3 * i);
      u.set([x, y, gap], 3 * i);
    }
    const r = spatialShellResponse(d, u),
      csr = sparseSpatialShellResponse(s, u);
    expect(r.internal).toEqual(csr.internal);
    expect(r.interfaces[0]!.points.filter((p) => p.opening < 0).length).toBe(row[6]!);
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3,
        l = (k + 2) % 3;
      let F = 0,
        T = 0;
      for (let i = 0; i < 4; i++) {
        F -= r.internal[6 * i + k]!;
        T -=
          r.internal[6 * i + 3 + k]! +
          d.rest[3 * i + j]! * r.internal[6 * i + l]! -
          d.rest[3 * i + l]! * r.internal[6 * i + j]!;
      }
      // Chrono reports the box reaction at its own top face. PhysJS applies
      // the opposite reaction at the penetrating upper point for balance.
      const lever = (j === 2 ? gap * row[7 + l]! : 0) - (l === 2 ? gap * row[7 + j]! : 0);
      impulse = Math.max(impulse, Math.abs(row[7 + k]! - row[13 + k]!));
      force = Math.max(force, Math.abs(row[7 + k]! - F));
      moment = Math.max(moment, Math.abs(row[10 + k]! - T));
      shifted = Math.max(shifted, Math.abs(row[10 + k]! + lever - T));
    }
  }

  expect(impulse).toBeLessThan(1e-9);
  expect(force).toBeLessThan(8.1e-5);
  expect(moment).toBeCloseTo(0.064, 4);
  expect(shifted).toBeLessThan(2.4e-5);
}, 30000);

const motion = readFileSync(
  new URL('fixtures/chrono-shell-sliding-motion.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
for (const [id, v0] of [0.5, 2.25, 3].entries())
  it(
    'replays 100 Chrono sliding increments with initial speed ' + v0,
    () => {
      const opts = {
        ...mesh,
        nodes: mesh.nodes.map(({ position }, i) => ({
          position,
          fixed: i < 4 ? Array<boolean>(6).fill(true) : [false, true, false, true, true, true],
          load: [0, 0, i < 4 ? 0 : -20, 0, 0, 0],
        })),
      };
      const d = createSpatialShell(opts),
        s = createSparseSpatialShell(opts);
      let x = 0,
        v = 0,
        z = 0,
        fx = 0,
        fz = 0,
        samples = 0,
        exact = v0;
      for (const m of [d, s]) {
        for (let i = 4; i < 8; i++) {
          m.velocity[6 * i] = v0;
          m.displacement[3 * i + 2] = -0.004;
        }
      }
      for (let step = 1; step <= 100; step++) {
        stepSpatialShell(d, 0.001);
        stepSparseSpatialShell(s, 0.001);
        // Before any point loses support, backward Euler solves
        // 4 (v_next − v)/h = −min(20, 10000 h v_next).
        exact = exact >= 2.005 ? exact - 0.005 : exact / 1.0025;
        if (id < 2 || step <= 50) expect(s.velocity[24]).toBeCloseTo(exact, 8);
        const ref = motion.find((r) => r[0] === id && r[2] === step);
        if (!ref) continue;
        samples++;
        expect(ref[1]).toBe(v0);
        const avg = (a: Float64Array, j: number, stride: number) =>
          [4, 5, 6, 7].reduce((sum, k) => sum + a[stride * k + j]! / 4, 0);
        const total = (a: Float64Array, j: number) =>
          [0, 1, 2, 3].reduce((sum, k) => sum - a[6 * k + j]!, 0);
        for (const m of [d, s]) {
          x = Math.max(x, Math.abs(avg(m.displacement, 0, 3) - ref[3]!));
          v = Math.max(v, Math.abs(avg(m.velocity, 0, 6) - ref[4]!));
          z = Math.max(z, Math.abs(avg(m.displacement, 2, 3) - ref[5]!));
          fx = Math.max(fx, Math.abs(total(m.reaction, 0) - ref[6]!));
          fz = Math.max(fz, Math.abs(total(m.reaction, 2) - ref[7]!));
        }
        for (const [i, dx] of d.displacement.entries())
          expect(dx).toBeCloseTo(s.displacement[i]!, 9);
      }
      expect(x).toBeLessThan([1.34e-5, 1.47e-5, 2.81e-4][id]!);
      expect(v).toBeLessThan([2.44e-4, 5.52e-4, 0.0173][id]!);
      expect(z).toBeLessThan([4.7e-9, 4.1e-9, 0.00029][id]!);
      expect(fx).toBeLessThan([0.0126, 0.0387, 2.74][id]!);
      expect(fz).toBeLessThan([5.8e-5, 6.7e-5, 19.51][id]!);
      if (id === 2) expect(fz).toBeGreaterThan(19);
      expect(samples).toBe(7);
    },
    60000
  );
