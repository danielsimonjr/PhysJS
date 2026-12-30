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
  readFileSync(new URL('fixtures/chrono-ancf-ortho-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const materials = [
  {
    young1: 2.1e6,
    young2: 1.1e6,
    young3: 0.7e6,
    poisson12: 0,
    poisson13: 0,
    poisson23: 0,
    shear12: 610000,
    shear13: 390000,
    shear23: 320000,
  },
  {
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
  {
    young1: 1.2e6,
    young2: 2.4e6,
    young3: 1.8e6,
    poisson12: 0.09,
    poisson13: 0.21,
    poisson23: -0.08,
    shear12: 310000,
    shear13: 450000,
    shear23: 540000,
  },
  {
    young1: 7.4e6,
    young2: 0.9e6,
    young3: 0.86e6,
    poisson12: 0.28,
    poisson13: 0.24,
    poisson23: 0.19,
    shear12: 430000,
    shear13: 415000,
    shear23: 290000,
  },
];
function options(
  n: number,
  alphaDamp: number,
  index: number,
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
      orthotropic: materials[index]!,
      alphaDamp,
      materialFrame: 'chrono-10',
      // Chrono 10 measured Sxy / (2G Exy) = k2, Sxz / (2G Exz) = k1.
      shearFactorY: k2,
      shearFactorZ: k1,
    })),
  };
}
it('matches orthotropic Chrono 3243 strain, stress, restoring forces and consistent inertia under finite twist and shear', () => {
  const table = read('local');
  expect(table).toHaveLength(120);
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
  expect(maxima[2]).toBeLessThan(4e-9);
  expect(maxima[3]).toBeLessThan(1e-14);
}, 30000);
const tip = read('tip');
// One complete trajectory per material in CI. The external comparison
// also covers every mesh and damping combination in the fixture.

const staticOptions = { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 0 };
for (const [index, n, mode] of [
  [1, 1, 0],
  [2, 2, 0.003],
  [3, 4, -1],
] as const) {
  it(
    'reproduces Chrono orthotropic material ' +
      index +
      ' under torsional loading with ' +
      n +
      (n === 1 ? ' element, ' : ' elements, ') +
      (mode < 0 ? 'static' : mode + ' s damping'),
    () => {
      expect(tip).toHaveLength(189);
      const data = tip
        .filter((row) => row[0] === index)
        .map((row) => row.slice(1))
        .filter(
          (row) => row[0] === n && (mode < 0 ? row[2] === -1 : row[2]! > 0 && row[1] === mode)
        );
      expect(data).toHaveLength(mode < 0 ? 5 : 8);
      const opts = options(n, Math.max(0, mode), index);
      const s = n === 1 ? createAncfBeam(opts) : createSparseAncfBeam(opts);
      const offset = 12 * n;
      for (const row of data) {
        s.load[offset + 8] = row[3]! / 2;
        s.load[offset + 10] = -row[3]! / 2;
        if (mode < 0) {
          if (s.type === 'ancf-beam') solveAncfBeam(s, staticOptions);
          else solveSparseAncfBeam(s, staticOptions);
          const root = ancfBeamMoment(s, 0, s.reaction),
            end = ancfBeamMoment(s, n);
          for (let k = 0; k < 3; k++) expect(root[k]! + end[k]!).toBeCloseTo(0, 7);
        } else {
          if (s.type === 'ancf-beam') stepAncfBeam(s, 0.005, { steps: 5 });
          else stepSparseAncfBeam(s, 0.005, { steps: 5 });
        }
        for (let j = 0; j < 12; j++) {
          const error = Math.abs(s.rest[offset + j]! + s.displacement[offset + j]! - row[4 + j]!);
          expect(error).toBeLessThan(1e-10);
          expect(Math.abs(s.velocity[offset + j]! - row[16 + j]!)).toBeLessThan(5e-9);
        }
      }
    },
    30000
  );
}

it('matches native rotated meshes in tension and compression by rotating the material in a straight beam', () => {
  const rows = read('tension');
  expect(rows).toHaveLength(18);
  for (let i = 0; i < rows.length; i += 2) {
    const row = rows[i]!;
    const n = row[0]!,
      h = row[4]! / 2;
    const materialRotation = [Math.cos(h), ...row.slice(1, 4).map((x) => x * Math.sin(h))];
    const o = options(n, 0, 3);
    const s = createSparseAncfBeam({
      ...o,
      elements: o.elements.map((e) => ({ ...e, materialFrame: 'section', materialRotation })),
    });
    // Recover the last member's forces without contributions from adjoining elements.
    const last = createAncfBeam({
      nodes: o.nodes.slice(0, 2),
      elements: [{ ...o.elements[0]!, materialRotation }],
    });
    for (const v of rows.slice(i, i + 2)) {
      s.load[12 * n] = v[5]!;
      solveSparseAncfBeam(s, staticOptions);
      const q = Array.from(s.displacement.slice(-12), (x, j) => x + s.rest[12 * n + j]!);
      const p = ancfBeamPoint(s, n - 1, 0.62, -0.5, 0.7);
      last.displacement.set(s.displacement.slice(-24));
      const forces = Array.from(ancfBeamResponse(last).internal, (x) => -x);
      let slot = 6;
      for (const [data, tolerance] of [
        [q, 1e-11],
        [p.strain.flat(), 1e-12],
        [p.stress.flat(), 1e-6],
        [forces, 1e-8],
      ] as const)
        for (const x of data) expect(Math.abs(v[slot++]! - x)).toBeLessThan(tolerance);
      expect(v.length).toBe(slot);
    }
  }
}, 30000);
