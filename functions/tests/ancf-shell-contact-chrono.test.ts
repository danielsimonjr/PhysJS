import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createSparseAncfShell,
  stepSparseAncfShell,
  sparseAncfShellContactResponse,
} from '../src/index';

const table = (name: string) =>
  readFileSync(new URL('fixtures/chrono-3443-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
function testPanel(slope: number, velocity: number[]) {
  return createSparseAncfShell({
    nodes: (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(([x, y]) => ({
      position: [x, y, slope * x * y],
      gradientX: [1, 0, slope * y],
      gradientY: [0, 1, slope * x],
      gradientZ: [0, 0, 1],
    })),
    elements: [
      {
        nodes: [0, 1, 2, 3],
        lengthX: 1,
        lengthY: 1,
        formulation: 'chrono-10',
        layers: [{ thickness: 0.05, density: 40, young: 60000, poisson: 0.2 }],
      },
    ],
    sphereContact: {
      surface: 'triangles',
      spheres: [{ center: [0.72, 0.38, 0.051], radius: 0.025, mass: 0.25, velocity }],
      normalStiffness: 5000,
      ...(velocity[0] ? { friction: 0.22, shearStiffness: 7500 } : {}),
    },
  });
}
it('matches native ANCF 3443 triangle contact force and spin impulse and resolves the diagonal once', () => {
  const rows = table('contact');
  expect(rows).toHaveLength(54);
  let force = 0,
    torque = 0,
    doubles = 0;
  for (const speed of [0, 0.4, 4]) {
    const s = testPanel(0.16, [speed, 0, 0]);
    for (const row of rows.filter((r) => r[2] === speed)) {
      expect(row[6]).toBe(2);
      s.displacement.set(
        row.slice(3, 6).map((x, k) => x - s.rest[48 + k]!),
        48
      );
      const report = sparseAncfShellContactResponse(s, s.displacement, 0.0005);
      const count = row[7]!;
      if (count === 2) {
        doubles++;
        expect(report.points).toHaveLength(1);
        continue;
      }
      expect(report.points).toHaveLength(count);
      for (let k = 0; k < 3; k++) {
        force = Math.max(force, Math.abs(report.load[48 + k]! - row[14 + k]!));
        const moment = row[20 + k]! * ((0.4 * 0.25 * 0.025 ** 2) / 0.0005);
        torque = Math.max(torque, Math.abs(report.load[51 + k]! - moment));
      }
    }
  }
  expect(doubles).toBe(6);
  expect(force).toBeLessThan(6e-5);
  expect(torque).toBeLessThan(5e-6);
}, 30000);
it('converges toward the free shell and sphere trajectory from native 3443 impact', () => {
  const records = table('impact');
  expect(records).toHaveLength(16);
  let previous = Infinity;
  for (const rate of [1, 2]) {
    const s = testPanel(0, [0, 0, -1]);
    let position = 0,
      velocity = 0,
      panel = 0;
    for (const row of records.filter((r) => r[2] === rate)) {
      for (let i = 0; i < rate; i++)
        stepSparseAncfShell(s, 0.0005 / rate, { relativeTolerance: 1e-9, absoluteTolerance: 1e-8 });
      for (let k = 0; k < 3; k++) {
        position = Math.max(
          position,
          Math.abs(s.rest[48 + k]! + s.displacement[48 + k]! - row[6 + k]!)
        );
        velocity = Math.max(velocity, Math.abs(s.velocity[48 + k]! - row[9 + k]!));
        for (const j of [0, 1, 2, 3]) {
          const i = j * 12 + k;
          panel = Math.max(panel, Math.abs(s.rest[i]! + s.displacement[i]! - row[21 + 3 * j + k]!));
        }
      }
    }
    expect(position).toBeLessThan(8e-5);
    expect(velocity).toBeLessThan(0.022);
    expect(panel).toBeLessThan(0.00055);
    expect(position + panel).toBeLessThan(previous);
    previous = position + panel;
  }
}, 30000);
