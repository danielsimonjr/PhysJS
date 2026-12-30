import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addSoftBody,
  createWasmSoftStepper,
  createWorld,
  getLinearVelocity,
  softGrid,
  softState,
  stepSoftBodies,
} from '../src/index';

const dt = 1 / 120;
const scalar = createWasmSoftStepper({ simd: 'off' }),
  simd = createWasmSoftStepper({ simd: 'required' });
const types = ['capsule2d', 'capsule', 'cylinder', 'cone'] as const;
const close = (actual: readonly number[], expected: number[], digits = 9) => {
  expect(actual).toHaveLength(expected.length);
  for (const [k, x] of expected.entries()) expect(actual[k]).toBeCloseTo(x, digits);
};

// Independent column integration along Y for each X (and Z). The code
// under test instead clips across XZ at each height.
const cuts = {
  capsule2d: [0.1749902390443024, 0.3042037945151662, 0.3616728954334379],
  capsule: [0.03470669641498341, 0.2702410696163661, 0.3269088595069261, 0.24784244739591735],
  cylinder: [0.012160698153840552, 0.2813349336344144, 0.175, 0.25917322099590934],
  cone: [0.00017933991410528722, 0.17649854842296556, 0.1209811036547096, 0.15034483113781538],
};
const side = {
  capsule2d: [0.11991654121805599, 0.399930925677103, 0],
  capsule: [0.06047144707665979, 0.38654606644981354, 0, 0],
  cylinder: [0.05043763859916095, 0.38661603797455707, 0, 0],
  cone: [0.008245604290774318, 0.35982088047165445, -0.06823068340594424, 0],
};

for (const type of types) {
  const dims = type === 'capsule2d' ? 2 : 3;
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const lo = v(0.15, 0.1, 0.12),
    hi = v(1, 1, 1);
  const radius = 0.5,
    halfHeight = 0.25;
  const volume =
    type === 'capsule2d'
      ? Math.PI / 4 + 0.5
      : type === 'capsule'
        ? Math.PI * (1 / 8 + 1 / 6)
        : type === 'cylinder'
          ? Math.PI / 8
          : Math.PI / 24;
  function spin(p: readonly number[], angle: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    return v(c * p[0]! - s * p[1]!, s * p[0]! + c * p[1]!, p[2]);
  }
  function cut(
    lower: number[],
    upper: number[],
    opts: {
      angle?: number;
      shift?: number[];
      advance?: typeof stepSoftBodies;
      scale?: number;
      angleShell?: number;
      dynamic?: boolean;
    } = {}
  ) {
    const {
      angle = 0,
      shift = v(0, 0),
      advance = stepSoftBodies,
      scale = 1,
      angleShell = angle,
      dynamic = false,
    } = opts;
    const w = createWorld({ dims, gravity: v(0, 0) });
    const h = addBody(w, {
      type: dynamic ? 'dynamic' : 'static',
      mass: 2 ** dims,
      inertia: type === 'cone' ? [0.375, 0.6, 0.375] : dims === 2 ? [0.5] : [0.5, 0.5, 0.5],
      position: shift,
    });
    addCollider(w, h, {
      shape: { type, radius: radius * scale, halfHeight: halfHeight * scale },
      density: 1,
      contributesMass: false,
      rotation: dims === 2 ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    });
    const grid = softGrid(
      lower.map((x, i) => (x + upper[i]!) / 2),
      lower.map((x, i) => (upper[i]! - x) / 2),
      v(2, 2, 2)
    );
    const positions = grid.positions.map((p) =>
      spin(Array.from(p), angleShell).map((x, i) => shift[i]! + scale * x)
    );
    const s = addSoftBody(w, {
      ...grid,
      positions,
      particleRadius: 0,
      material: { volumeHertz: 0, edgeHertz: 0 },
    });
    const report = advance(w, [s], dt, { iterations: 1, surfaceContacts: { recovery: true } });
    return {
      report,
      hit: report.recovery!.rigidOverlaps[0],
      rigid: getLinearVelocity(w, h),
      soft: softState(s),
    };
  }
  describe(type + ' volume recovery', () => {
    it('matches SciPy first moments and finite differences of the measure in each direction', () => {
      const baseline = cut(lo, hi).hit!;
      close([baseline.measure, ...baseline.point], cuts[type], 10);
      for (const angleShell of [0, 0.33]) {
        const hit = cut(lo, hi, { angleShell }).hit!;
        const move = (axis: number, delta: number) => {
          const f = (x: number, i: number) => (i === axis ? x + delta : x);
          return cut(lo.map(f), hi.map(f), { angleShell }).hit!.measure;
        };
        const gradient = spin(
          lo.map((_, i) => (move(i, 1e-6) - move(i, -1e-6)) / 2e-6),
          angleShell
        );
        const slope = Math.hypot(...gradient);
        close(
          hit.normal,
          gradient.map((g) => g / slope),
          7
        );
        expect(hit.depth).toBeCloseTo(hit.measure / slope, 8);
      }
    });

    it('transforms oblique clipped moments to the world frame and scales measure, depth and normals', () => {
      const baseline = cut(lo, hi).hit!;
      const shift = v(-4, 3, 2);
      for (const angle of [Math.PI / 2, -0.83])
        for (const scale of [0.1, 3]) {
          const hit = cut(lo, hi, { angle, shift, scale }).hit!;
          expect(hit.measure / (baseline.measure * scale ** dims)).toBeCloseTo(1, 8);
          close(
            hit.point,
            spin(baseline.point, angle).map((x, i) => shift[i]! + x * scale)
          );
          close(hit.normal, spin(baseline.normal, angle));
          expect(hit.depth).toBeCloseTo(scale * baseline.depth, 9);
        }
    });

    it('balances the impulse on the free pair and reproduces the reference side cut on each integrator', () => {
      const a = v(0.3, -0.3, -0.3),
        b = v(1.3, 0.3, 0.3);
      const fixed = cut(a, b);
      expect(fixed.soft.velocities.reduce((sum, u) => sum + u[0]!, 0) / 2 ** dims).toBeCloseTo(
        type === 'cone' ? 0.4932462601707193 : 0.5,
        10
      );
      const solve = (advance: typeof stepSoftBodies) => {
        const { hit, report, soft, rigid } = cut(a, b, { advance, dynamic: true });
        expect(report.surfaceContacts).toEqual([]);
        close([hit!.measure, ...hit!.point], side[type], 10);
        close(hit!.normal, v(-1, 0));
        const softMomentum = lo.map((_, k) => soft.velocities.reduce((sum, u) => sum + u[k]!, 0));
        close(
          softMomentum,
          Array.from(rigid, (u) => -u * 2 ** dims)
        );
        close(
          hit!.impulse,
          softMomentum.map((p) => -p)
        );
        expect(rigid[0]).toBeCloseTo(type === 'cone' ? -0.23662946639757754 : -0.25, 10);
        return [hit, soft.velocities, Array.from(rigid)];
      };
      const reference = solve(stepSoftBodies);
      expect(solve(scalar)).toEqual(reference);
      expect(solve(simd)).toEqual(reference);
    });

    it('clips the axial end and handles complete containment in either direction', () => {
      const entire = cut(v(-2, -2, -2), v(2, 2, 2)).hit!;
      expect(entire.measure).toBeCloseTo(volume, 12);
      close(entire.point, v(0, 0));
      const small = cut(v(-0.02, -0.02, -0.02), v(0.02, 0.02, 0.02)).hit!;
      expect(small.measure).toBeCloseTo(0.04 ** dims, 12);
      close(small.point, v(0, 0));
      const upper = cut(v(-1, 0, -1), hi).hit!;
      const size = type === 'cone' ? volume * 0.75 ** 3 : volume / 2;
      const section = dims === 2 ? 1 : Math.PI * (type === 'cone' ? 0.375 : 0.5) ** 2;
      expect(upper.measure).toBeCloseTo(size, 12);
      expect(upper.depth).toBeCloseTo(size / section, 11);
      close(upper.normal, v(0, -1));
      if (type === 'cone') close(upper.point, v(0, 0.09375));
      if (type === 'cylinder') close(upper.point, v(0, 0.125));
      expect(cut(v(0.5, -1, -1), hi).hit).toBeUndefined();
      if (dims === 3) expect(cut(v(0.4, -1, 0.4), hi).hit).toBeUndefined();
    });

    if (type === 'capsule2d' || type === 'capsule')
      it('finds a thin oblique cap between sample heights, with no shell vertex inside', () => {
        const angle = Math.asin(0.4),
          depth = 1e-4;
        const hit = cut(v(radius + halfHeight * Math.sin(angle) - depth, -1, -1), hi, {
          angleShell: angle,
        }).hit!;
        const theta = Math.acos(1 - depth / radius);
        const expected =
          dims === 2
            ? radius ** 2 * (theta - Math.sin(theta) * Math.cos(theta))
            : Math.PI * depth ** 2 * (radius - depth / 3);
        expect(hit.measure / expected).toBeCloseTo(1, 7);
        close(hit.normal, spin(v(-1, 0), angle), 7);
      });
  });
}
