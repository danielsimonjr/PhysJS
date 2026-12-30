import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamPoint,
  ancfBeamResponse,
  solveAncfBeam,
  solveSparseAncfBeam,
  stepAncfBeam,
  stepSparseAncfBeam,
  type AncfQuadraticBeamOptions,
} from '../src/index';

const read = (name: string) =>
  readFileSync(new URL('fixtures/chrono-ancf-3333-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
function options(
  n: number,
  material: number,
  geometry: number,
  alphaDamp: number,
  gravity = [0, 0, 0]
): AncfQuadraticBeamOptions {
  const properties = material
    ? {
        orthotropic: {
          young1: 2.1e6,
          young2: 1.1e6,
          young3: 0.7e6,
          poisson12: 0.21,
          poisson13: 0.17,
          poisson23: 0.13,
          shear12: 610000,
          shear13: 390000,
          shear23: 320000,
        },
      }
    : { young: 1e6, poisson: 0.3 };
  return {
    interpolation: 'quadratic',
    gravity,
    nodes: Array.from({ length: 2 * n + 1 }, (_, j) => {
      const t = j / (2 * n),
        s = Math.sin(0.6 * t),
        c = Math.cos(0.6 * t);
      return {
        position: geometry === 1 ? [s / 0.6, (1 - c) / 0.6, 0] : [t, 0, 0],
        directorY: geometry === 1 ? [-s, c, 0] : geometry === 2 ? [0, c, s] : [0, 1, 0],
        directorZ: geometry === 2 ? [0, -s, c] : [0, 0, 1],
        fixed: Array<boolean>(9).fill(j === 0),
      };
    }),
    elements: Array.from({ length: n }, (_, i) => ({
      ...properties,
      nodes: [2 * i, 2 * i + 2, 2 * i + 1],
      length: 1 / n,
      width: 0.1,
      height: 0.08,
      density: 500,
      materialFrame: 'chrono-10',
      shearFactorY: 0.76,
      shearFactorZ: 0.83,
      alphaDamp,
    })),
  };
}
it('matches 72 imposed native 3333 states, mass, gravity and tangent actions including curved and twisted initial geometry', () => {
  const rows = read('local');
  expect(rows).toHaveLength(72);
  const max = Array<number>(7).fill(0);
  for (const row of rows) {
    const s = createAncfBeam(options(1, row[0]!, row[1]!, row[2]!, [1, -9.81, 0.5]));
    // Both the CSV and element use A, B, C ordering with C at midspan.
    // Mesh indices instead increase along the length (A, C, B).
    const dofs = s.elements[0]!.dofs;
    let j = 4;
    for (const offset of [18, 9]) {
      for (let i = 0; i < 9; i++) s.displacement[offset + i] = row[j++]! - s.rest[offset + i]!;
      for (let i = 0; i < 9; i++) s.velocity[offset + i] = row[j++]!;
    }
    const p = ancfBeamPoint(s, 0, 0.62, -0.5, 0.7),
      r = ancfBeamResponse(s);
    const action = (matrix: typeof r.tangent) =>
      dofs.map((i) => dofs.reduce((sum, col, k) => sum + matrix[i]![col]! * Math.cos(0.71 * k), 0));
    const mass = Array.from({ length: 81 }, (_, i) =>
      s.massMatrix.get(dofs[3 * Math.floor(i / 9)]!, dofs[3 * (i % 9)]!)
    );
    const groups = [
      dofs.map((i) => -r.internal[i]!),
      action(r.tangent),
      action(r.dampingMatrix),
      p.strain.flat(),
      p.stress.flat(),
      mass,
      dofs.map((i) => s.load[i]!),
    ];
    for (const [k, values] of groups.entries())
      for (const x of values) max[k] = Math.max(max[k]!, Math.abs(x - row[j++]!));
    expect(j).toBe(row.length);
  }
  for (const [i, tol] of [2e-11, 3e-10, 1e-12, 1e-14, 2e-9, 1e-14, 6e-14].entries())
    expect(max[i]).toBeLessThan(tol);
}, 30000);
const paths = read('paths');
// The standalone sweep covers all 54 histories. Exercise representative
// cases here, including one full damped pulse on a curved mesh.
for (const [material, geometry, n, mode] of [
  [0, 0, 1, -1],
  [1, 2, 1, 0],
  [0, 1, 2, 0.003],
  [1, 2, 4, -1],
] as const)
  it(
    'matches native 3333 tip and middle motion for geometry ' +
      geometry +
      ', n=' +
      n +
      ', mode=' +
      mode,
    () => {
      expect(paths).toHaveLength(306);
      const rows = paths.filter(
        (r) =>
          r[0] === material &&
          r[1] === geometry &&
          r[2] === n &&
          (mode < 0 ? r[4] === -1 : r[4]! > 0 && r[3] === mode)
      );
      expect(rows).toHaveLength(mode < 0 ? 5 : 6);
      const opts = options(n, material, geometry, Math.max(0, mode));
      const s = n === 1 ? createAncfBeam(opts) : createSparseAncfBeam(opts);
      const base = n * 18;
      for (const row of rows) {
        const f = row[5]!;
        s.load[base] = 6 * f;
        s.load[base + 1] = -0.2 * f;
        s.load[base + 2] = 0.15 * f;
        s.load[base + 5] = 0.08 * f;
        s.load[base + 7] = -0.08 * f;
        if (mode < 0) {
          const control = { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 0 };
          if (s.type === 'ancf-beam') solveAncfBeam(s, control);
          else solveSparseAncfBeam(s, control);
        } else if (s.type === 'ancf-beam') stepAncfBeam(s, 0.005, { steps: 5 });
        else stepSparseAncfBeam(s, 0.005, { steps: 5 });
        for (const [k, o] of [base, base - 9].entries()) {
          for (let j = 0; j < 9; j++) {
            const a = s.displacement[o + j]! + s.rest[o + j]!;
            expect(Math.abs(a - row[6 + 18 * k + j]!)).toBeLessThan(j < 3 ? 4e-11 : 3e-10);
            expect(Math.abs(s.velocity[o + j]! - row[15 + 18 * k + j]!)).toBeLessThan(
              j < 3 ? 3e-9 : 3e-8
            );
          }
        }
      }
    },
    30000
  );
