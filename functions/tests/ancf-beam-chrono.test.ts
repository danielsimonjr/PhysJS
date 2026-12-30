import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamPoint,
  ancfBeamResponse,
  ancfBeamMoment,
  solveAncfBeam,
  solveSparseAncfBeam,
  stepAncfBeam,
  stepSparseAncfBeam,
  type AncfBeamOptions,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('fixtures/chrono-ancf-beam-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
function options(
  n: number,
  alphaDamp: number,
  poisson = 0.3,
  k1 = 0.83,
  k2 = 0.76,
  arc = false
): AncfBeamOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        c = Math.cos(arc ? 0.6 * t : 0),
        s = Math.sin(arc ? 0.6 * t : 0);
      return {
        position: arc ? [s / 0.6, (1 - c) / 0.6, 0] : [t, 0, 0],
        slope: [c, s, 0],
        directorY: [-s, c, 0],
        directorZ: [0, 0, 1],
        fixed: Array<boolean>(12).fill(i === 0),
      };
    }),
    elements: Array.from({ length: n }, (_, i) => ({
      nodes: [i, i + 1],
      length: 1 / n,
      width: 0.1,
      height: 0.08,
      density: 500,
      young: 1e6,
      poisson,
      alphaDamp,
      materialFrame: 'chrono-10',
      // Chrono 10 measured Sxy / (2G Exy) = k2, Sxz / (2G Exz) = k1.
      shearFactorY: k2,
      shearFactorZ: k1,
    })),
  };
}
it('matches Chrono 3243 strain, stress, restoring forces and consistent inertia under finite twist and shear', () => {
  const table = read('local');
  expect(table).toHaveLength(60);
  const maxima = [0, 0, 0, 0];
  for (const row of table) {
    const s = createAncfBeam(options(1, row[1]!, row[0]!, row[2]!, row[3]!, row[4]! >= 7));
    s.displacement.set(
      row.slice(5, 17).map((x, i) => x - s.rest[12 + i]!),
      12
    );
    s.velocity.set(row.slice(17, 29), 12);
    const p = ancfBeamPoint(s, 0, 0.62, -0.5, 0.7);
    const forces = Array.from(ancfBeamResponse(s).internal, (x) => -x);
    const mass = Array.from({ length: 64 }, (_, i) =>
      s.massMatrix.get(3 * Math.floor(i / 8), 3 * (i % 8))
    );
    let j = 29;
    for (const [k, a] of [forces, p.strain.flat(), p.stress.flat(), mass].entries())
      for (const value of a) maxima[k] = Math.max(maxima[k]!, Math.abs(value - row[j++]!));
    expect(j).toBe(row.length);
  }
  expect(maxima[0]).toBeLessThan(3e-11);
  expect(maxima[1]).toBeLessThan(1e-14);
  expect(maxima[2]).toBeLessThan(2e-9);
  expect(maxima[3]).toBeLessThan(1e-14);
}, 30000);
const tip = read('tip');
for (const n of [1, 2, 4, 8])
  for (const mode of [-1, 0, 0.003]) {
    it(
      'reproduces Chrono torsional loading with ' +
        n +
        ' elements, ' +
        (mode < 0 ? 'static' : mode + ' s damping'),
      () => {
        const data = tip.filter(
          (row) => row[0] === n && (mode < 0 ? row[2] === -1 : row[2]! > 0 && row[1] === mode)
        );
        expect(data).toHaveLength(mode < 0 ? 5 : 8);
        const opts = options(n, Math.max(0, mode));
        const s = n === 1 ? createAncfBeam(opts) : createSparseAncfBeam(opts);
        const offset = 12 * n;
        for (const row of data) {
          s.load[offset + 8] = row[3]! / 2;
          s.load[offset + 10] = -row[3]! / 2;
          if (mode < 0) {
            if (s.type === 'ancf-beam') solveAncfBeam(s, { steps: 4 });
            else solveSparseAncfBeam(s, { steps: 4 });
            const root = ancfBeamMoment(s, 0, s.reaction),
              end = ancfBeamMoment(s, n);
            for (let k = 0; k < 3; k++) expect(root[k]! + end[k]!).toBeCloseTo(0, 7);
          } else {
            if (s.type === 'ancf-beam') stepAncfBeam(s, 0.005, { steps: 5 });
            else stepSparseAncfBeam(s, 0.005, { steps: 5 });
          }
          for (let j = 0; j < 12; j++) {
            const error = Math.abs(s.rest[offset + j]! + s.displacement[offset + j]! - row[4 + j]!);
            expect(error).toBeLessThan(j < 3 ? 1e-10 : mode < 0 ? 1e-8 : 1e-10);
            expect(Math.abs(s.velocity[offset + j]! - row[16 + j]!)).toBeLessThan(5e-9);
          }
        }
      },
      30000
    );
  }
