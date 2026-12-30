import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  stepSpatialShell,
  stepSparseSpatialShell,
  type SpatialShellOptions,
} from '../src/continuum';

const rows = readFileSync(new URL('fixtures/chrono-shell-capsule.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
function setup(row: number[], flexible = false): SpatialShellOptions {
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  return {
    nodes: [
      ...corners.map(([u, v]) => ({
        position: [u!, v!, 0],
        fixed: Array<boolean>(6).fill(!flexible || u === 0),
      })),
      { position: row.slice(0, 3), mass: 0.25, inertia: 0.002 },
    ],
    elements: [
      {
        nodes: [0, 1, 2, 3],
        thickness: 0.05,
        young: 60000,
        density: 40,
        poisson: 0.2,
        formulation: 'reissner',
        torqueFactor: 0.1,
      },
    ],
    sphereContact: {
      surface: 'triangles',
      normalStiffness: 5000,
      spheres: [{ node: 4, radius: 0.025, halfAxis: row.slice(3, 6) }],
    },
  };
}
it('checks native Chrono cap, barrel, parallel and diagonal contacts against a two-triangle shell', () => {
  expect(rows).toHaveLength(154);
  let force = 0,
    moment = 0,
    parallel = 0,
    split = 0,
    peakParallel = 0;
  for (const row of rows.slice(0, 64)) {
    const p = setup(row);
    const r = spatialShellResponse(createSpatialShell(p));
    const sparse = sparseSpatialShellResponse(createSparseSpatialShell(p));
    expect(sparse.internal).toEqual(r.internal);
    const point = r.sphereContact!.points[0];
    const count = row[10]!;
    expect(r.sphereContact!.points).toHaveLength(Math.min(count, 1));
    if (count === 2) {
      split++;
      expect(row.slice(0, 2)).toEqual([0.5, 0.5]);
    }
    const centered = point?.spine?.feature === 'parallel';
    if (centered) parallel++;
    let diff = 0,
      err = 0;
    for (let k = 0; k < 3; k++) {
      const f = -r.internal[24 + k]!,
        m = -r.internal[27 + k]!;
      diff = Math.max(diff, Math.abs(f - row[20 + k]! / Math.max(1, count)));
      err = Math.max(err, Math.abs(m - row[23 + k]!));
    }
    force = Math.max(diff, force);
    if (!centered) moment = Math.max(err, moment);
    else peakParallel = Math.max(peakParallel, err);
  }
  expect(split).toBe(6);
  expect(parallel).toBe(18);
  expect(force).toBeLessThan(0.00021);
  expect(moment).toBeLessThan(0.00002);
  // The native code assigns the resultant to one side in parallel contact.
  // We center the single resultant and suppress duplicate diagonal hits.
  expect(peakParallel).toBeCloseTo(12, 4);
}, 60000);
for (const flexible of [false, true])
  it(
    'measures rotating oblique capsule impact against a ' +
      (flexible ? 'clamped' : 'supported') +
      ' Reissner shell',
    () => {
      for (const rate of [1, 2, 4]) {
        const samples = rows.slice(64).filter((r) => r[6] === rate && r[7] === (flexible ? 2 : 1));
        expect(samples).toHaveLength(15);
        const p = setup(samples[0]!, flexible);
        const s = rate === 2 ? createSparseSpatialShell(p) : createSpatialShell(p);
        s.velocity[26] = -1;
        const dt = 0.0005 / rate;
        let position = 0,
          speed = 0,
          spin = 0,
          corner = 0;
        for (let i = 1; i <= 60 * rate; i++) {
          if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
          else stepSparseSpatialShell(s, dt);
          const row = samples.find((r) => r[8] === i);
          if (!row) continue;
          for (let k = 0; k < 3; k++) {
            position = Math.max(
              position,
              Math.abs(s.rest[12 + k]! + s.displacement[12 + k]! - row[11 + k]!)
            );
            speed = Math.max(speed, Math.abs(s.velocity[24 + k]! - row[14 + k]!));
            spin = Math.max(spin, Math.abs(s.velocity[27 + k]! - row[17 + k]!));
          }
          for (let k = 0; k < 6; k++)
            corner = Math.max(
              corner,
              Math.abs(s.rest[3 + k]! + s.displacement[3 + k]! - row[26 + k]!)
            );
        }
        expect(position).toBeLessThan(0.0011 / rate);
        expect(speed).toBeLessThan(0.082 / rate);
        expect(spin).toBeLessThan(0.83 / rate);
        expect(corner).toBeLessThan(flexible ? 0.00027 : 3e-12);
        if (flexible && rate === 4) {
          // The small terminal rebound is sensitive to damping.
          // Bound its absolute error independently of the dominant spin.
          expect(Math.abs(s.velocity[26]! - samples.at(-1)![16]!)).toBeLessThan(0.0203);
        }
      }
    },
    120000
  );
