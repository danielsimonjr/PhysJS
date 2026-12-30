import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createAncfCable,
  createSparseAncfCable,
  ancfCableResponse,
  sparseAncfCableResponse,
  ancfCableSection,
  solveAncfCable,
  solveSparseAncfCable,
  stepAncfCable,
  stepSparseAncfCable,
  type AncfCableOptions,
} from '../src/continuum';

function rows(name: string) {
  return readFileSync(new URL('fixtures/chrono-ancf-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
function mesh(n: number, L = 1): AncfCableOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [(L * i) / n, 0, 0],
      slope: [1, 0, 0],
      fixed: Array<boolean>(6).fill(!i),
    })),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      young: 1e5,
      area: 0.01,
      inertia: 0.0001,
      density: 500,
    })),
  };
}
it('compares all 12 ChElementCableANCF force components and section values for three lengths', () => {
  const data = rows('local');
  expect(data).toHaveLength(21);
  let force = 0,
    strain = 0,
    curvature = 0;
  for (const row of data) {
    const p = mesh(1, row[0]!);
    const dense = createAncfCable(p),
      sparse = createSparseAncfCable(p);
    for (let j = 0; j < 6; j++) dense.displacement[6 + j] = row[1 + j]! - dense.rest[6 + j]!;
    const section = ancfCableSection(dense, 0, 0.5);
    const a = ancfCableResponse(dense),
      b = sparseAncfCableResponse(sparse, dense.displacement);
    expect(a.internal).toEqual(b.internal);
    for (let j = 0; j < 12; j++) force = Math.max(force, Math.abs(a.internal[j]! + row[7 + j]!));
    strain = Math.max(strain, Math.abs(2 * section.strain - row[19]!));
    curvature = Math.max(curvature, Math.abs(section.curvature - row[20]!));
  }
  expect(force).toBeLessThan(1e-10);
  expect(strain).toBeLessThan(1e-13);
  expect(curvature).toBeLessThan(1e-12);
});
for (const rate of [0, 1, 2])
  it(
    'compares a three-dimensional cable with varying element count and rate ' + rate,
    () => {
      const data = rows('tip');
      expect(data).toHaveLength(80);
      for (const n of [1, 2, 4, 8]) {
        const p = mesh(n);
        const s = n === 2 ? createSparseAncfCable(p) : createAncfCable(p);
        const tip = 6 * n;
        let position = 0,
          slope = 0,
          velocity = 0,
          gradientRate = 0;
        for (const row of data.filter((r) => r[0] === n && r[1] === rate)) {
          s.load.set(row.slice(3, 6), tip);
          if (rate) {
            if (s.type === 'ancf-cable') stepAncfCable(s, 0.005, { steps: 5 * rate });
            else stepSparseAncfCable(s, 0.005, { steps: 5 * rate });
          } else {
            if (s.type === 'ancf-cable') solveAncfCable(s, { steps: 8 });
            else solveSparseAncfCable(s, { steps: 8 });
          }
          for (let k = 0; k < 3; k++) {
            position = Math.max(
              position,
              Math.abs(row[6 + k]! - (s.rest[tip + k]! + s.displacement[tip + k]!))
            );
            slope = Math.max(
              slope,
              Math.abs(row[9 + k]! - (s.rest[tip + 3 + k]! + s.displacement[tip + 3 + k]!))
            );
            velocity = Math.max(velocity, Math.abs(row[12 + k]! - s.velocity[tip + k]!));
            gradientRate = Math.max(
              gradientRate,
              Math.abs(row[15 + k]! - s.velocity[tip + 3 + k]!)
            );
          }
        }
        expect(position).toBeLessThan(rate ? 1e-10 : 2e-8);
        expect(slope).toBeLessThan(rate ? 1e-10 : 3e-8);
        expect(velocity).toBeLessThan(1e-9);
        expect(gradientRate).toBeLessThan(1e-7);
      }
    },
    180000
  );
