import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createAncfBeam,
  createSparseAncfBeam,
  ancfBeamLayerPoint,
  ancfBeamResponse,
  solveAncfBeam,
  solveSparseAncfBeam,
  stepAncfBeam,
  stepSparseAncfBeam,
  type AncfBeamOptions,
} from '../src/index';
const read = (name: string) =>
  readFileSync(new URL('fixtures/chrono-ancf-layers-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
const materials = [
  { young: 1.3e6, poisson: 0.26 },
  {
    orthotropic: {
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
  },
  {
    orthotropic: {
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
  },
] as const;
const stacks = [
  [
    [0.02, 1000, 0, 0.003, 0],
    [0.04, 1000, 0, 0.003, 0],
    [0.02, 1000, 0, 0.003, 0],
  ],
  [
    [0.015, 1550, -0.52, 0.003, 1],
    [0.05, 470, 0, 0.008, 0],
    [0.015, 1550, 0.52, 0.003, 1],
  ],
  [
    [0.014, 1320, -0.37, 0, 1],
    [0.036, 420, 0.22, 0.006, 2],
    [0.03, 1610, 0.51, 0.002, 1],
  ],
] as const;
function options(stack: number, n: number, damping = true): AncfBeamOptions {
  const layers = stacks[stack]!.map(([thickness, density, angle, alphaDamp, id]) => ({
    ...materials[id],
    thickness,
    density,
    materialRotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    alphaDamp: damping ? alphaDamp : 0,
    shearFactorY: 0.76,
    shearFactorZ: 0.83,
  }));
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      slope: [1, 0, 0],
      directorY: [0, 1, 0],
      directorZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({ nodes: [i, i + 1], width: 0.1, layers })),
  };
}

it('matches offset and rotated Chrono elements including projected inertia and tangent actions', () => {
  const rows = read('local');
  expect(rows).toHaveLength(36);
  const max = Array<number>(5).fill(0);
  for (const row of rows) {
    const s = createAncfBeam(options(row[0]!, 1, !!row[1]));
    s.displacement.set(
      row.slice(3, 15).map((x, i) => x - s.rest[12 + i]!),
      12
    );
    s.velocity.set(row.slice(15, 27), 12);
    const r = ancfBeamResponse(s);
    // K and R act on a fixed virtual variation in all 24 coordinates.
    const product = (matrix: typeof r.tangent) =>
      matrix.map((a) => a.reduce((sum, v, i) => sum + v * Math.cos(0.97 * i), 0));
    const mass = Array.from({ length: 64 }, (_, i) =>
      s.massMatrix.get(3 * Math.floor(i / 8), 3 * (i % 8))
    );
    const S = [0, 1, 2].flatMap((layer) =>
      ancfBeamLayerPoint(s, 0, layer, 0.6, 0.35, 0.65).stress.flat()
    );
    let k = 27;
    for (const [j, values] of [
      r.internal.map((x) => -x),
      product(r.tangent),
      product(r.dampingMatrix),
      mass,
      S,
    ].entries())
      for (const x of values) max[j] = Math.max(max[j]!, Math.abs(x - row[k++]!));
    expect(k).toBe(row.length);
  }
  for (const [i, tol] of [1e-10, 1e-9, 1e-11, 2e-14, 1e-8].entries())
    expect(max[i]).toBeLessThan(tol);
}, 30000);

// A representative history per layup in CI. The external run also
// evaluates each other mesh and static/transient combination.
const paths = read('paths');
for (const [index, n, moving] of [
  [0, 1, false],
  [1, 1, true],
  [2, 2, false],
  [2, 2, true],
] as const)
  it(
    'reproduces ' +
      (moving ? 'dynamic' : 'static') +
      ' layered reactions and tip motion for stack ' +
      index +
      ', n=' +
      n,
    () => {
      expect(paths).toHaveLength(99);
      const s =
        n === 1 ? createAncfBeam(options(index, n)) : createSparseAncfBeam(options(index, n));
      const rows = paths.filter((r) => r[0] === index && r[1] === n && r[2]! > 0 === moving);
      expect(rows).toHaveLength(moving ? 6 : 5);
      const base = 12 * n;
      for (const row of rows) {
        const f = row[3]!;
        s.load[base] = 12 * f;
        s.load[base + 1] = -0.14 * f;
        s.load[base + 2] = 0.18 * f;
        s.load[base + 8] = 0.06 * f;
        s.load[base + 10] = -0.06 * f;
        if (moving) {
          const control = { steps: 5, absoluteTolerance: 1e-8, relativeTolerance: 0 };
          if (s.type === 'ancf-beam') stepAncfBeam(s, 0.005, control);
          else stepSparseAncfBeam(s, 0.005, control);
        } else {
          const control = { steps: 4, absoluteTolerance: 1e-10, relativeTolerance: 0 };
          if (s.type === 'ancf-beam') solveAncfBeam(s, control);
          else solveSparseAncfBeam(s, control);
        }
        for (let i = 0; i < 12; i++) {
          const q = s.displacement[base + i]! + s.rest[base + i]!;
          expect(Math.abs(q - row[4 + i]!)).toBeLessThan(1e-9);
          expect(Math.abs(s.velocity[base + i]! - row[16 + i]!)).toBeLessThan(1e-7);
          expect(Math.abs(s.reaction[i]! - row[28 + i]!)).toBeLessThan(moving ? 5e-8 : 1e-9);
        }
      }
    },
    30000
  );
