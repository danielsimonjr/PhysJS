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

const rows = readFileSync(new URL('fixtures/chrono-shell-sphere.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
function setup(x: number, y: number, z: number, flexible = false): SpatialShellOptions {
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
      { position: [x, y, z], mass: 0.25 },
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
    sphereContact: { normalStiffness: 5000, spheres: [{ node: 4, radius: 0.025 }] },
  };
}
it('matches native Chrono triangle forces on faces, edges, vertices and back faces and isolates diagonal double hits', () => {
  expect(rows).toHaveLength(138);
  let peak = 0,
    duplicate = 0;
  for (const row of rows.slice(0, 48)) {
    const x = row[0]!,
      y = row[1]!,
      z = row[2]!,
      count = row[8]!;
    const input = setup(x, y, z);
    const r = spatialShellResponse(createSpatialShell(input));
    const sparse = sparseSpatialShellResponse(createSparseSpatialShell(input));
    expect(r.internal).toEqual(sparse.internal);
    expect(row[7]).toBe(2);
    expect(r.sphereContact!.points.length).toBe(Math.min(1, count));
    const delta = [Math.min(0, x), Math.min(0, y), z],
      d = Math.hypot(...delta);
    const force = 5000 * Math.max(0, 0.05 - d);
    if (count === 2) {
      expect([x, y]).toEqual([0.5, 0.5]);
      duplicate++;
    }
    for (let k = 0; k < 3; k++) {
      const f = -r.internal[24 + k]!;
      expect(f).toBeCloseTo((force * delta[k]!) / d, 9);
      peak = Math.max(peak, Math.abs(f - row[15 + k]! / Math.max(1, count)));
    }
  }

  expect(duplicate).toBe(6);
  expect(peak).toBeLessThan(0.00005);
}, 30000);
for (const [flexible, surface] of [
  [false, 'bilinear'],
  [true, 'bilinear'],
  [true, 'triangles'],
] as const)
  it(
    'measures ' +
      surface +
      ' rigid sphere impact against a ' +
      (flexible ? 'clamped' : 'supported') +
      ' native Reissner shell',
    () => {
      let count = 0;
      for (const rate of [1, 2, 4]) {
        const p = setup(0.72, 0.38, 0.051, flexible);
        const input = { ...p, sphereContact: { ...p.sphereContact!, surface } };
        const s = rate === 2 ? createSparseSpatialShell(input) : createSpatialShell(input);
        s.velocity[26] = -1;
        const samples = rows.slice(48).filter((r) => r[3] === rate && r[4] === (flexible ? 2 : 1));
        const dt = 0.0005 / rate;
        let speed = 0,
          position = 0,
          corner = 0;
        for (let i = 1; i <= 60 * rate; i++) {
          if (s.type === 'spatial-shell') stepSpatialShell(s, dt);
          else stepSparseSpatialShell(s, dt);
          const row = samples.find((r) => r[6] === i);
          if (!row) continue;
          for (let k = 0; k < 3; k++) {
            speed = Math.max(speed, Math.abs(s.velocity[24 + k]! - row[12 + k]!));
            position = Math.max(
              position,
              Math.abs(s.rest[12 + k]! + s.displacement[12 + k]! - row[9 + k]!)
            );
          }
          for (let j = 0; j < 6; j++)
            corner = Math.max(
              corner,
              Math.abs(s.rest[j + 3]! + s.displacement[j + 3]! - row[18 + j]!)
            );
          count++;
        }
        if (!flexible) {
          expect(speed).toBeLessThan(0.111 / rate);
          expect(position).toBeLessThan(0.0008 / rate);
          expect(corner).toBeLessThan(6e-12);
        } else if (surface === 'triangles') {
          expect(speed).toBeLessThan(0.13 / rate);
          expect(position).toBeLessThan(0.0012 / rate);
          expect(corner).toBeLessThan(0.00055);
        } else {
          // A bilinear map distributes load to all corners even for a hit on just one triangle.
          expect(speed).toBeLessThan(0.06);
          expect(position).toBeLessThan(0.001);
          expect(corner).toBeLessThan(0.0029);
        }
      }
      expect(count).toBe(45);
    },
    90000
  );
