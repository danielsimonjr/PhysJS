import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as times,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createSpatialShell,
  spatialShellResponse,
  solveSpatialShell,
  stepSpatialShell,
  loadContinuum,
  serializeContinuum,
  type SpatialShell,
  type SpatialShellOptions,
} from '../src/continuum';

const fixed = [true, true, true, true, true, true];
const law = {
  lower: 0,
  upper: 1,
  normalStiffness: 10000,
  shearStiffness: 2500,
  strength: 100,
  fractureEnergy: 2.5,
};
const material = { thickness: 0.1, young: 60000, poisson: 0, density: 1 };
const area = 0.2;
function coupon(initialDamage = 0): SpatialShellOptions {
  return {
    nodes: [0, 0.1].flatMap((z) =>
      [
        [0, 0],
        [1, 0],
        [1, area],
        [0, area],
      ].map((xy) => ({ position: [...xy, z], fixed }))
    ),
    elements: [
      { nodes: [0, 1, 2, 3], ...material },
      { nodes: [4, 5, 6, 7], ...material },
    ],
    interfaces: [{ ...law, initialDamage }],
  };
}
function driven(force: number, damage = 0) {
  const o = coupon(damage);
  return createSpatialShell({
    ...o,
    nodes: o.nodes.map(({ position }, i) => ({
      position,
      load: [0, 0, ((i < 4 ? -1 : 1) * force) / 4, 0, 0, 0],
    })),
  });
}
function pull(s: SpatialShell, x: number, z: number) {
  for (let i = 4; i < 8; i++) s.prescribed.set([x, 0, z], 6 * i);
  solveSpatialShell(s, { steps: 2 });
  return spatialShellResponse(s);
}
function total(v: Float64Array, k: number, a = 4) {
  return [0, 1, 2, 3].reduce((sum, i) => sum + v[6 * (a + i) + k]!, 0);
}

describe('spatial shell cohesive interfaces', () => {
  it('recovers the bilinear opening and slip curves including work, unloading and closure', () => {
    for (const [k, ratio] of [
      [2, 1],
      [0, 2],
    ] as const) {
      const s = createSpatialShell(coupon());
      let u = 0,
        force = 0,
        work = 0;
      for (const [effective, traction] of [
        [0.005, 50],
        [0.01, 100],
        [0.03, 50],
        [0.015, 25],
        [0, 0],
        [0.03, 50],
        [0.05, 0],
        [0.07, 0],
      ] as const) {
        const x = ratio * effective;
        const response = pull(s, k === 0 ? x : 0, k === 2 ? x : 0);
        const next = total(s.reaction, k);
        expect(next).toBeCloseTo((area * traction) / ratio, 10);
        expect(total(s.reaction, k, 0)).toBeCloseTo(-next, 10);
        work += 0.5 * (force + next) * (x - u);
        expect(response.elastic + response.dissipated).toBeCloseTo(work, 11);
        if (k === 0) {
          expect(total(s.reaction, 4)).toBeCloseTo(-0.05 * next, 10);
          expect(total(s.reaction, 4, 0)).toBeCloseTo(-0.05 * next, 10);
        }
        u = x;
        force = next;
      }
      expect(work).toBeCloseTo(area * law.fractureEnergy, 11);
      const compression = pull(s, 0.003, -0.02);
      expect(compression.elastic).toBeCloseTo(0.4, 11);
      expect(compression.dissipated).toBeCloseTo(0.5, 11);
      for (const p of compression.interfaces[0]!.points) {
        expect(p.damage).toBe(1);
        expect(p.traction[0]!).toBeCloseTo(0, 10);
        expect(p.traction[2]!).toBeCloseTo(-200, 10);
      }
      const reopen = pull(s, 0.03, 0.03);
      expect(Math.hypot(...reopen.internal)).toBeLessThan(1e-10);
    }
  });

  it('shares irreversible damage across mixed modes but excludes normal compression from driving it', () => {
    const s = createSpatialShell(coupon());
    expect(pull(s, 0, -0.03).dissipated).toBe(0);
    const r = pull(s, 0.036, 0.024);
    expect(r.elastic).toBeCloseTo(0.15, 11);
    expect(r.dissipated).toBeCloseTo(0.25, 11);
    expect(total(s.reaction, 0)).toBeCloseTo(3, 11);
    expect(total(s.reaction, 2)).toBeCloseTo(8, 11);
    for (const p of r.interfaces[0]!.points) {
      expect(p.area).toBeCloseTo(0.05, 11);
      expect(p.peak).toBeCloseTo(0.03, 11);
      expect(p.damage).toBeCloseTo(5 / 6, 11);
      expect(p.traction[0]!).toBeCloseTo(15, 11);
      expect(p.traction[2]!).toBeCloseTo(40, 11);
    }
    const unload = pull(s, 0.012, -0.01);
    expect(unload.dissipated).toBeCloseTo(0.25, 11);
    expect(total(s.reaction, 0)).toBeCloseTo(1, 11);
    expect(total(s.reaction, 2)).toBeCloseTo(-20, 11);
    expect(pull(s, 0.1, -0.01).dissipated).toBeCloseTo(0.5, 11);
  });

  it('transfers uniform pressure through a free upper panel to the lower laminate', () => {
    const o = coupon();
    const s = createSpatialShell({
      ...o,
      nodes: o.nodes.map((node, i) => (i < 4 ? node : { position: node.position })),
    });
    s.pressure[1] = 80;
    const report = solveSpatialShell(s, { steps: 5 });
    expect(report.residual).toBeLessThan(1e-9);
    for (let i = 4; i < 8; i++) expect(s.displacement[3 * i + 2]!).toBeCloseTo(0.008, 10);
    expect(total(s.reaction, 2, 0)).toBeCloseTo(-16, 10);
    expect(spatialShellResponse(s).dissipated).toBe(0);
    s.pressure[1] = 0;
    solveSpatialShell(s);
    expect(Math.hypot(...s.displacement)).toBeLessThan(1e-10);
  });

  it('resolves independent damage fronts at the four material points', () => {
    const s = createSpatialShell(coupon());
    // Imposed opening across the width from 0 to 0.04 m. The two Gauss
    // points nearest the moving edge soften, while the opposite edge stays intact.
    s.prescribed[6 * 6 + 2] = s.prescribed[6 * 7 + 2] = 0.04;
    solveSpatialShell(s);
    const r = spatialShellResponse(s);
    const [a, b, c, d] = r.interfaces[0]!.points;
    expect(a!.damage).toBe(0);
    expect(b!.damage).toBe(0);
    expect(c!.damage).toBeGreaterThan(0.84);
    expect(d!.damage).toBeCloseTo(c!.damage, 12);
    const peak = 0.02 * (1 + 1 / Math.sqrt(3));
    expect(r.dissipated).toBeCloseTo((0.1 * 2.5 * (peak - 0.01)) / 0.04, 12);
    s.prescribed.fill(0);
    solveSpatialShell(s);
    const unloaded = spatialShellResponse(s);
    expect(unloaded.elastic).toBeLessThan(1e-24);
    expect(unloaded.dissipated).toBeCloseTo(r.dissipated, 12);
    expect(s.separationHistory[2]!).toBeCloseTo(peak, 12);
  });

  it('keeps traction, energy and spatial moments objective under a large superposed rotation', () => {
    const s = createSpatialShell(coupon());
    const r = pull(s, 0.036, 0.024);
    const q = axis([0.6, 0, 0.8], 2.7);
    for (let i = 0; i < 8; i++) {
      const x = Array.from(
        s.rest.slice(3 * i, 3 * i + 3),
        (v, k) => v + s.displacement[3 * i + k]!
      );
      const y = rotate(q, x).map((v, k) => v + 0.25 - s.rest[3 * i + k]!);
      s.displacement.set(y, 3 * i);
      s.rotation.set(q, 4 * i);
    }
    const t = spatialShellResponse(s);
    expect(t.elastic).toBeCloseTo(r.elastic, 11);
    expect(t.dissipated).toBeCloseTo(r.dissipated, 11);
    for (let i = 0; i < 48; i += 3) {
      const expected = rotate(q, Array.from(r.internal.slice(i, i + 3)));
      for (let k = 0; k < 3; k++) expect(t.internal[i + k]!).toBeCloseTo(expected[k]!, 9);
    }
  });

  it('differentiates the mixed-mode incremental work and all 48 physical actions during softening', () => {
    const s = createSpatialShell(coupon());
    for (let i = 0; i < 8; i++) {
      s.rotation.set(axis([0.6, 0.8, 0], 0.01 * (i - 3)), 4 * i);
      if (i >= 4) s.displacement.set([0.028, 0.004, 0.02 + 0.001 * (i - 4)], 3 * i);
    }
    // Include closing normal gap with evolving shear damage as a second case.
    for (const sign of [1, -1]) {
      for (let i = 4; i < 8; i++) s.displacement[3 * i + 2] = sign * (0.02 + 0.001 * (i - 4));
      const r = spatialShellResponse(s);
      for (const p of r.interfaces[0]!.points) {
        expect(p.damage).toBeGreaterThan(0);
        expect(p.damage).toBeLessThan(1);
      }
      for (let i = 0; i < 48; i++) {
        const a = Math.floor(i / 6),
          k = i % 6,
          h = 1e-6;
        function sample(dx: number) {
          const u = s.displacement.slice(),
            q = s.rotation.slice();
          if (k < 3) u[3 * a + k]! += dx;
          else
            q.set(
              times(
                axis(
                  [3, 4, 5].map((j) => Number(k === j)),
                  dx
                ),
                Array.from(q.slice(4 * a, 4 * a + 4))
              ),
              4 * a
            );
          return spatialShellResponse(s, u, q);
        }
        const left = sample(-h),
          right = sample(h);
        const slope = (right.elastic + right.dissipated - left.elastic - left.dissipated) / (2 * h);
        expect(slope).toBeCloseTo(r.internal[i]!, 5);
        for (let j = 0; j < 48; j++)
          expect((right.internal[j]! - left.internal[j]!) / (2 * h)).toBeCloseTo(
            r.tangent[j]![i]!,
            5
          );
      }
      expect(s.separationHistory.every((v) => v === 0)).toBe(true);
    }
  });

  it('reproduces the uniform two-panel Chrono bushing mode on three fixed secants', () => {
    // Native ChElementShellReissner4 pairs joined by four spherical bushings
    // with each coefficient scaled by one quarter of the bonded area.
    for (const [damage, z, v] of [
      [0, 0.0005975752129374762, -0.07855631552138304],
      [0.5, 0.001618993606599048, 0.015460285896805162],
      [1, 0.005500000000000005, 0.9999999999999998],
    ] as const) {
      const s = driven(2, damage);
      stepSpatialShell(s, 0.01, { steps: 10 });
      expect(s.displacement.at(-1)!).toBeCloseTo(z, 10);
      expect(s.velocity[6 * 7 + 2]!).toBeCloseTo(v, 8);
      expect(s.displacement[2]!).toBeCloseTo(-z, 10);
      for (const p of spatialShellResponse(s).interfaces[0]!.points)
        expect(p.damage).toBeCloseTo(damage, 11);
    }
  });

  it('tracks transient damage, arrest and runaway failure against an independent scalar recurrence', () => {
    for (const F of [14, 15, 16]) {
      const s = driven(F);
      const h = 0.001,
        steps = 20;
      stepSpatialShell(s, h * steps, { steps });
      let x = 0,
        v = 0,
        peak = 0;
      for (let t = 0; t < steps; t++) {
        let a = -1,
          b = 1;
        for (let j = 0; j < 70; j++) {
          const y = (a + b) / 2,
            gap = 2 * y;
          const limit = Math.max(0.01, peak, gap);
          const force =
            gap < 0 ? 2000 * gap : (Math.max(0, (20 * (0.05 - limit)) / 0.04) * gap) / limit;
          const residual = (0.02 * ((y - x) / h - v)) / h + force - F;
          if (residual > 0) b = y;
          else a = y;
        }
        const next = (a + b) / 2;
        v = (next - x) / h;
        x = next;
        peak = Math.max(peak, 2 * x);
      }
      expect(s.displacement.at(-1)!).toBeCloseTo(x, 10);
      expect(s.velocity[6 * 7 + 2]!).toBeCloseTo(v, 9);
      expect(s.separationHistory[0]!).toBeCloseTo(peak, 10);
      expect(spatialShellResponse(s).dissipated).toBeCloseTo(
        0.5 * Math.min(1, (peak - 0.01) / 0.04),
        10
      );
      if (F === 16) expect(peak).toBeGreaterThan(0.05);
      else expect(peak).toBeGreaterThan(2 * x);
    }
  });

  it('rolls back already accepted damage increments on both geometric and Newton failures', () => {
    const s = createSpatialShell(coupon());
    pull(s, 0, 0.012);
    for (let i = 4; i < 8; i++) s.prescribed[6 * i + 2] = 0.06;
    s.prescribed[30] = s.prescribed[36] = -1.1;
    const before = structuredClone(s);
    expect(() => solveSpatialShell(s, { steps: 3 })).toThrow();
    expect(s).toEqual(before);
    expect(() => stepSpatialShell(s, 0.01, { steps: 3 })).toThrow();
    expect(s).toEqual(before);
    const t = driven(16);
    const initial = structuredClone(t);
    expect(() => stepSpatialShell(t, 0.02, { steps: 20, maxIterations: 1 })).toThrow();
    expect(t).toEqual(initial);
  });

  it('loads a cross-ply peel coupon from YAML and propagates a front across adjacent panels', () => {
    const s = loadContinuum(
      readFileSync(new URL('../../examples/peel.yaml', import.meta.url), 'utf8'),
      'yaml'
    );
    if (s.type !== 'spatial-shell') throw new Error();
    solveSpatialShell(s, { steps: 4 });
    expect(s.reaction[62]! + s.reaction[68]!).toBeCloseTo(7.91258, 5);
    const early = spatialShellResponse(s);
    expect(early.dissipated).toBeCloseTo(0.02575935, 7);
    expect(early.interfaces[0]!.points.every((p) => p.damage > 0)).toBe(true);
    expect(early.interfaces[3]!.points.every((p) => p.damage === 0)).toBe(true);
    s.prescribed[62] = s.prescribed[68] = 0.08;
    solveSpatialShell(s, { steps: 12 });
    const next = spatialShellResponse(s);
    expect(next.dissipated).toBeCloseTo(0.31228429, 7);
    expect(next.interfaces[0]!.points.every((p) => p.damage === 1)).toBe(true);
    expect(next.interfaces[1]!.points[0]!.damage).toBe(1);
    expect(next.interfaces[1]!.points[1]!.damage).toBeCloseTo(0.99957305, 7);
    expect(next.interfaces[2]!.points.every((p) => p.damage > 0 && p.damage < 1)).toBe(true);
    expect(next.interfaces[3]!.points.every((p) => p.damage === 0)).toBe(true);
    expect(s.reaction[62]! + s.reaction[68]!).toBeCloseTo(3.002095, 5);
    expect(s.reaction.reduce((v, f, i) => v + (i % 6 === 2 ? f : 0), 0)).toBeCloseTo(0, 8);
    const json = serializeContinuum({ version: 1, type: 'spatial-shell', options: coupon(0.5) });
    const pair = loadContinuum(json);
    if (pair.type !== 'spatial-shell') throw new Error();
    expect(spatialShellResponse(pair).interfaces[0]!.points[0]!.damage).toBeCloseTo(0.5, 12);
  });

  it('rejects invalid laws, duplicate or mismatched panel pairs and corrupted state', () => {
    for (const bad of [
      { lower: -1 },
      { lower: 1 },
      { upper: 2 },
      { strength: 0 },
      { strength: NaN },
      { normalStiffness: -1 },
      { shearStiffness: 0 },
      { fractureEnergy: 0.5 },
      { initialDamage: -0.1 },
      { initialDamage: 1.1 },
      { other: 1 },
    ])
      expect(() => createSpatialShell({ ...coupon(), interfaces: [{ ...law, ...bad }] })).toThrow();
    expect(() => createSpatialShell({ ...coupon(), interfaces: [law, law] })).toThrow();
    expect(() =>
      createSpatialShell({
        ...coupon(),
        elements: [
          { ...material, nodes: [0, 1, 2, 3] },
          { ...material, nodes: [4, 7, 6, 5] },
        ],
      })
    ).toThrow();
    expect(() =>
      createSpatialShell({
        ...coupon(),
        elements: [
          { ...material, nodes: [0, 1, 2, 3] },
          { ...material, nodes: [4, 5, 6, 7], thickness: 0.11 },
        ],
      })
    ).toThrow();
    const s = createSpatialShell(coupon());
    s.separationHistory[1] = NaN;
    expect(() => spatialShellResponse(s)).toThrow();
    expect(() => solveSpatialShell(s)).toThrow();
  });
});
