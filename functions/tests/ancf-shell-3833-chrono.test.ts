import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createSparseAncfShell,
  createAncfShell,
  ancfShellPoint,
  ancfShellPointLoad,
  ancfShellLayerPoint,
  sparseAncfShellResponse,
  solveAncfShell,
  stepSparseAncfShell,
  type AncfShellLayer,
  type AncfShellElement,
} from '../src/index';

function data(name: string) {
  return readFileSync(new URL('fixtures/chrono-3833-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}
const peak = (x: ArrayLike<number>, y: number[]) => {
  expect(x.length).toBe(y.length);
  return Math.max(...Array.from(x, (a, i) => Math.abs(a - y[i]!)));
};
const iso = { density: 1200, young: 2.1e6, poisson: 0.26 };
const lower: AncfShellLayer = {
  density: 1550,
  thickness: 0.018,
  angle: -0.27,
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
};
function element(law: number): AncfShellElement {
  return {
    nodes: [0, 1, 2, 3, 4, 5, 6, 7],
    lengthX: 1,
    lengthY: 0.42,
    formulation: 'chrono-10',
    midsurfaceOffset: law === 2 ? 0.009 : 0,
    layers:
      law === 2
        ? [lower, { ...iso, thickness: 0.042 }]
        : [{ ...iso, thickness: 0.06, alphaDamp: 0.004 }],
  };
}
it('matches Chrono 10 ANCF 3833 forces, matrix products, layer stress and spatial von Mises', () => {
  const fields = data('fields'),
    points = data('points');
  expect(fields).toHaveLength(48);
  expect(points).toHaveLength(6);
  for (const law of [2, 4]) {
    const rows = fields.filter((r) => r[1] === law);
    const nodes = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const get = (k: number) => rows[i * 3 + k]!.slice(4, 7);
      return { position: get(0), gradientZ: get(1), curvatureZ: get(2) };
    });
    const s = createSparseAncfShell({
      family: '3833',
      nodes,
      elements: [element(law)],
      gravity: [0.51, -0.27, -9.81],
    });
    if (law === 2) {
      const loads = data('load');
      expect(loads).toHaveLength(4);
      for (const row of loads) {
        const f = ancfShellPointLoad(s, 0, row[2]!, row[3]!, row[4]!, [1, 0, 0]);
        expect(
          peak(
            f.filter((_, i) => i % 3 === 0),
            row.slice(6)
          )
        ).toBeLessThan(1e-13);
      }
    }
    const vector = (i: number) => rows.flatMap((r) => r.slice(i, i + 3));
    s.displacement.set(vector(7));
    s.velocity.set(vector(10));
    const r = sparseAncfShellResponse(s);
    const du = Array.from(s.rest, (_, i) => Math.cos(0.193 * (i + 1)));
    expect(peak(r.internal, vector(13))).toBeLessThan(1e-8);
    expect(peak(r.tangent.matvec(du), vector(16))).toBeLessThan(1e-7);
    expect(peak(r.dampingMatrix.matvec(du), vector(19))).toBeLessThan(1e-9);
    expect(peak(s.massMatrix.matvec(du), vector(22))).toBeLessThan(1e-12);
    expect(peak(s.load, vector(25))).toBeLessThan(1e-10);
    for (const p of points.filter((a) => a[1] === law)) {
      const x = [p[4]!, p[5]!, p[6]!] as const;
      const whole = ancfShellPoint(s, 0, ...x),
        ply = ancfShellLayerPoint(s, 0, p[3]!, ...x);
      expect(peak(whole.referenceStrain.flat(), p.slice(7, 16))).toBeLessThan(1e-12);
      expect(peak(ply.referenceStress.flat(), p.slice(16, 25))).toBeLessThan(1e-7);
      expect(Math.abs(ply.cauchyVonMises - p[25]!)).toBeLessThan(1e-7);
    }
  }
});
it('reproduces static and implicit 3833 responses of a curved two-layer cantilever', () => {
  const rows = data('motion');
  expect(rows).toHaveLength(6);
  const stations = [
    [0, 0],
    [1, 0],
    [1, 0.42],
    [0, 0.42],
    [0.5, 0],
    [1, 0.21],
    [0.5, 0.42],
    [0, 0.21],
  ] as const;
  const nodes = stations.map(([x, y]) => {
    const a = 0.65 * x,
      c = Math.cos(a),
      s = Math.sin(a);
    return {
      position: [s / 0.65, y, (1 - c) / 0.65],
      gradientZ: [-s, 0, c],
      curvatureZ: [0.012 * y, -0.004, 0.027 * x],
      fixed: Array<boolean>(9).fill(x === 0),
    };
  });
  const options = { family: '3833' as const, nodes, elements: [element(2)] };
  const d = createAncfShell(options),
    s = createSparseAncfShell(options);
  for (const row of rows) {
    const model = row[3]! < 0 ? d : s;
    if (!row[4]) {
      model.load.set(
        [0.27, -0.1, 0.8].map((x) => row[5]! * x),
        9
      );
      model.load.set(
        [0.16, 0.19, 1.1].map((x) => row[5]! * x),
        18
      );
      const opts = { absoluteTolerance: 1e-11, relativeTolerance: 1e-11 };
      if (model.type === 'ancf-shell') solveAncfShell(model, opts);
      else stepSparseAncfShell(model, 0.006, opts);
    }
    const start = 9 + 9 * row[4]!;
    expect(peak(model.displacement.slice(start, start + 3), row.slice(6, 9))).toBeLessThan(1e-9);
    expect(peak(model.displacement.slice(start + 3, start + 9), row.slice(9, 15))).toBeLessThan(
      1e-8
    );
    expect(peak(model.velocity.slice(start, start + 3), row.slice(15, 18))).toBeLessThan(1e-9);
    expect(peak(model.velocity.slice(start + 3, start + 9), row.slice(18, 24))).toBeLessThan(1e-7);
  }
}, 30000);
