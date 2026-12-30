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
} from '../src/continuum';

function rows(name: string) {
  return readFileSync(new URL('fixtures/chrono-ancf-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',').map(Number));
}
const material = {
  young: 1e5,
  density: 500,
  area: 0.01,
  inertia: 0.0001,
  reference: 'chrono-10' as const,
};
it('matches Chrono setup offsets and velocity-dependent forces under imposed motion', () => {
  const data = rows('rates');
  expect(data).toHaveLength(84);
  let force = 0,
    strain = 0,
    curvature = 0;
  for (const row of data) {
    const initial = data.find((r) => r[0] === row[0] && r[1] === 0)!.slice(4, 16);
    const config = {
      nodes: [0, 6].map((j) => ({
        position: initial.slice(j, j + 3),
        slope: initial.slice(j + 3, j + 6),
      })),
      elements: [{ ...material, nodes: [0, 1], alphaDamp: row[2]! }],
    };
    const m = createAncfCable(config);
    m.displacement.set(row.slice(4, 16).map((x, i) => x - m.rest[i]!));
    m.velocity.set(row.slice(16, 28));
    const a = ancfCableResponse(m);
    const b = sparseAncfCableResponse(createSparseAncfCable(config), m.displacement, m.velocity);
    expect(a.internal).toEqual(b.internal);
    for (const [i, x] of a.internal.entries()) force = Math.max(force, Math.abs(x + row[28 + i]!));
    const section = ancfCableSection(m, 0, 0.5);
    strain = Math.max(strain, Math.abs(2 * section.strain - row[40]!));
    curvature = Math.max(curvature, Math.abs(section.curvature - row[41]!));
  }
  expect(force).toBeLessThan(1e-10);
  expect(strain).toBeLessThan(1e-13);
  expect(curvature).toBeLessThan(1e-12);
}, 180000);

function arc(n: number, alpha: number) {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => {
      const theta = (0.7 * i) / n,
        co = Math.cos(theta),
        si = Math.sin(theta);
      return {
        position: [si / 0.7, (1 - co) / 0.7, 0],
        slope: [co, si, 0],
        fixed: Array<boolean>(6).fill(i === 0),
      };
    }),
    elements: Array.from({ length: n }, (_, i) => ({
      ...material,
      nodes: [i, i + 1],
      alphaDamp: Math.max(0, alpha),
    })),
  };
}
for (const n of [1, 2, 4])
  it(
    'matches curved cable loading and damped release, element count ' + n,
    () => {
      for (const alpha of [-1, 0, 0.006, 0.025]) {
        const config = arc(n, alpha);
        const s = n === 2 ? createSparseAncfCable(config) : createAncfCable(config);
        const data = rows('arc').filter((r) => r[0] === n && r[1] === alpha);
        expect(data).toHaveLength(alpha < 0 ? 3 : 12);
        const tip = 6 * n;
        const max = [0, 0, 0, 0];
        for (const row of data) {
          s.load.set(row.slice(3, 6), tip);
          if (alpha < 0) {
            if (s.type === 'ancf-cable') solveAncfCable(s, { steps: 8 });
            else solveSparseAncfCable(s, { steps: 8 });
          } else {
            if (s.type === 'ancf-cable') stepAncfCable(s, 0.005, { steps: 5 });
            else stepSparseAncfCable(s, 0.005, { steps: 5 });
          }
          for (let i = 0; i < 12; i++) {
            const j = tip + (i % 6);
            const got = i < 6 ? s.rest[j]! + s.displacement[j]! : s.velocity[j]!;
            const group = Math.floor(i / 3);
            max[group] = Math.max(max[group]!, Math.abs(got - row[6 + i]!));
          }
        }
        expect(max[0]).toBeLessThan(alpha < 0 ? 5e-9 : 5e-10);
        expect(max[1]).toBeLessThan(5e-9);
        expect(max[2]).toBeLessThan(1e-8);
        expect(max[3]).toBeLessThan(2e-7);
      }
    },
    180000
  );
it('captures initial material damping in the Chrono force offset when setup is moving', () => {
  const data = rows('startup');
  expect(data).toHaveLength(6);
  let error = 0;
  for (const row of data) {
    const nodes = [0, 6].map((i) => ({
      position: row.slice(3 + i, 6 + i),
      slope: row.slice(6 + i, 9 + i),
      velocity: row.slice(15 + i, 21 + i),
    }));
    const s = createAncfCable({
      nodes,
      elements: [{ ...material, nodes: [0, 1], alphaDamp: row[2]! }],
    });
    expect(ancfCableResponse(s).materialPower).toBeGreaterThan(0);
    if (row[1]) s.velocity.fill(0);
    const a = ancfCableResponse(s);
    for (let i = 0; i < 12; i++) error = Math.max(error, Math.abs(a.internal[i]! + row[27 + i]!));
  }
  expect(error).toBeLessThan(1e-10);
});
