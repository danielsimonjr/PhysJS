import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  ancfBrickPoint,
  ancfBrickPointLoad,
  createSparseAncfBrick,
  createAncfBrick,
  sparseAncfShellResponse,
  solveAncfShell,
  stepSparseAncfShell,
  type AncfBrickElement,
} from '../src/index';

function data(name: string) {
  return readFileSync(new URL('fixtures/chrono-3843-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}
function error(a: ArrayLike<number>, b: number[]) {
  expect(a.length).toBe(b.length);
  return Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)));
}
function brick(nodes: number[], orthotropic = true): AncfBrickElement {
  return {
    nodes,
    formulation: 'chrono-10',
    lengthX: 1,
    lengthY: 0.42,
    lengthZ: 0.24,
    ...(orthotropic
      ? {
          density: 1550,
          orthotropic: {
            young1: 4.6e6,
            young2: 2.2e6,
            young3: 1.8e6,
            poisson12: 0.21,
            poisson13: 0.18,
            poisson23: 0.27,
            shear12: 0.94e6,
            shear13: 0.72e6,
            shear23: 0.64e6,
          },
        }
      : { density: 1200, young: 2.1e6, poisson: 0.26, alphaDamp: 0.004 }),
  };
}

it('matches Chrono 10 warped 3843 point loads, material fields, damping, gravity and all matrix actions', () => {
  for (const law of [1, 2]) {
    const rows = data('fields').filter((r) => r[1] === law);
    expect(rows).toHaveLength(32);
    const nodes = Array.from({ length: 8 }, (_, i) => {
      const get = (j: number) => rows[4 * i + j]!.slice(4, 7);
      return { position: get(0), gradientX: get(1), gradientY: get(2), gradientZ: get(3) };
    });
    const s = createSparseAncfBrick({
      nodes,
      bricks: [brick([0, 1, 2, 3, 4, 5, 6, 7], law === 1)],
      gravity: [0.51, -0.27, -9.81],
    });
    for (const r of data('load')) {
      const f = [1, -0.51, 0.27],
        m = r[4];
      const q = ancfBrickPointLoad(s, 0, r[1]!, r[2]!, r[3]!, m ? [0, 0, 0] : f, m ? f : undefined);
      expect(error(q, r.slice(6))).toBeLessThan(2e-13);
      expect(ancfBrickPoint(s, 0, r[1]!, r[2]!, r[3]!).referenceJacobian).toBeCloseTo(r[5]!, 13);
    }
    s.displacement.set(rows.flatMap((r) => r.slice(7, 10)));
    s.velocity.set(rows.flatMap((r) => r.slice(10, 13)));
    const du = Array.from({ length: 96 }, (_, i) => Math.cos(0.193 * (i + 1)));
    const R = sparseAncfShellResponse(s);
    for (const [j, v] of [
      R.internal,
      R.tangent.matvec(du),
      R.dampingMatrix.matvec(du),
      s.massMatrix.matvec(du),
      s.load,
    ].entries()) {
      expect(
        error(
          v,
          rows.flatMap((r) => r.slice(13 + 3 * j, 16 + 3 * j))
        )
      ).toBeLessThan([1e-7, 1e-6, 1e-8, 1e-11, 1e-10][j]!);
    }
    const points = data('points').filter((r) => r[1] === law);
    expect(points).toHaveLength(2);
    for (const r of points) {
      const p = ancfBrickPoint(s, 0, r[3]!, r[4]!, r[5]!);
      expect(error(p.referenceStrain.flat(), r.slice(6, 15))).toBeLessThan(1e-13);
      expect(error(p.referenceStress.flat(), r.slice(15, 24))).toBeLessThan(1e-7);
      expect(Math.abs(p.cauchyVonMises - r[24]!)).toBeLessThan(1e-7);
    }
  }
});

it('matches Chrono curved orthotropic cantilever equilibrium and implicit motion including gradient rates', () => {
  const nodes = [];
  for (const x of [0, 1])
    for (const z of [0, 0.24])
      for (const y of [0, 0.42]) {
        const c = Math.cos(0.65 * x),
          t = Math.sin(0.65 * x),
          r = 1 - 0.65 * z;
        nodes.push({
          position: [(t * r) / 0.65, y, (1 - c * r) / 0.65],
          gradientX: [r * c, 0, r * t],
          gradientY: [0, 1, 0],
          gradientZ: [-t, 0, c],
          fixed: Array<boolean>(12).fill(!x),
        });
      }
  const model = { nodes, bricks: [brick([0, 4, 5, 1, 2, 6, 7, 3])], gravity: [0, 0, 0] };
  const stat = createAncfBrick(model),
    dyn = createSparseAncfBrick(model);
  const rows = data('motion');
  expect(rows).toHaveLength(6);
  for (const r of rows) {
    const s = r[3]! < 0 ? stat : dyn;
    if (!r[4]) {
      s.load.set(
        [2.7, -1, 8].map((x) => r[5]! * x),
        72
      );
      s.load.set(
        [1.6, 1.9, 11].map((x) => r[5]! * x),
        84
      );
      const opts = { absoluteTolerance: 1e-9, relativeTolerance: 1e-11 };
      if (s.type === 'ancf-shell') solveAncfShell(s, opts);
      else stepSparseAncfShell(s, 0.006, opts);
    }
    const start = 72 + r[4]! * 12;
    expect(error(s.displacement.slice(start, start + 12), r.slice(6, 18))).toBeLessThan(1e-10);
    expect(error(s.velocity.slice(start, start + 12), r.slice(18, 30))).toBeLessThan(1e-8);
  }
}, 30000);
