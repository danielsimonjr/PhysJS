import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { sampleAncfCablePairs, createAncfCable } from '../src/index';

// Independent one-step Chrono 10 SMC controls. Accumulate the two
// node-cloud directions with half of each station's Gauss weight.
const rows = readFileSync(new URL('fixtures/chrono-cable-lines.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
it('checks the two projected line loads against native node clouds and records segment controls', () => {
  expect(rows).toHaveLength(126);
  let total = 0,
    missed = 0,
    peak = 0,
    pass = 0;
  for (let i = 0; i < 42; i++) {
    const a = rows[i]!,
      b = rows[i + 42]!,
      control = rows[i + 84]!;
    expect([a[1], b[1], control[1]]).toEqual([0, 1, -1]);
    expect(control.slice(8)).toEqual(Array<number>(7).fill(0));
    for (const row of [b, control]) {
      expect(row[0]).toBe(a[0]!);
      expect(row.slice(2, 8)).toEqual(a.slice(2, 8));
    }
    const n = a[0]!,
      z = a[2]!,
      theta = a[3]!;
    const slope = [Math.cos(theta), Math.sin(theta), 0];
    const model = createAncfCable({
      selfContact: {
        cableRadius: 0.025,
        normalStiffness: 5000,
        normalDamping: 20,
        shearStiffness: 2500,
        shearDamping: 5,
        friction: 0.25,
        automatic: { maxSpacing: 1 / n },
      },
      elements: [
        [0, 1],
        [2, 3],
      ].map((nodes) => ({
        nodes,
        young: 1e5,
        area: 0.01,
        inertia: 0.0001,
        density: 500,
        length: 1,
      })),
      nodes: [
        ...[0, 1].map((t) => ({ position: [t, 0, 0], slope: [1, 0, 0] })),
        ...[-0.5, 0.5].map((t) => ({
          position: [0.5 + t * slope[0]!, t * slope[1]!, z],
          slope,
          velocity: [...a.slice(4, 7), 0, 0, 0],
        })),
      ],
    });
    const report = sampleAncfCablePairs(model, 0.001 / a[7]!);
    for (const [side, row] of [a, b].entries()) {
      const points = report.points.filter((p) => p.a.element === side);
      expect(points.length).toBe(row[8]!);
      total += points.length;
      for (const k of [0, 1, 2])
        for (const j of [0, 1]) {
          const measured = points.reduce(
            (sum, p) => sum + (p.a.element === j ? p.a.force : p.b.force)[k]!,
            0
          );
          pass = Math.max(pass, Math.abs(measured - row[9 + 3 * j + k]! / (4 * n)));
        }
    }
    for (let k = 0; k < 3; k++) {
      const expected = (a[12 + k]! + b[12 + k]!) / (4 * n);
      peak = Math.max(peak, Math.abs(expected - report.load[12 + k]! - report.load[18 + k]!));
    }
    missed += report.discovery!.unresolved.length;
  }
  expect(total).toBe(1320);
  expect(missed).toBe(6);
  expect(peak).toBeLessThan(1.06e-5);
  expect(pass).toBeLessThan(9.4e-6);
}, 60000);
