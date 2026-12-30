import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createSparseAncfShell,
  createAncfShell,
  ancfShellPoint,
  ancfShellLayerPoint,
  sparseAncfShellResponse,
  solveAncfShell,
  stepSparseAncfShell,
  type AncfShellLayer,
  type AncfShellElement,
} from '../src/index';

function data(name: string) {
  return readFileSync(new URL('fixtures/chrono-3443-' + name + '.csv', import.meta.url), 'utf8')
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
    nodes: [0, 1, 2, 3],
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
it('matches Chrono 10 ANCF 3443 forces, matrix products, layer stress and spatial von Mises', () => {
  const fields = data('fields'),
    points = data('points');
  expect(fields).toHaveLength(32);
  expect(points).toHaveLength(6);
  for (const law of [2, 4]) {
    const rows = fields.filter((r) => r[1] === law);
    const nodes = [0, 1, 2, 3].map((i) => {
      const get = (k: number) => rows[i * 4 + k]!.slice(4, 7);
      return { position: get(0), gradientX: get(1), gradientY: get(2), gradientZ: get(3) };
    });
    const s = createSparseAncfShell({
      nodes,
      elements: [element(law)],
      gravity: [0.51, -0.27, -9.81],
    });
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
it('replays a bowed orthotropic Chrono 3443 panel through load reversal and transient release', () => {
  const rows = data('motion');
  expect(rows).toHaveLength(30);
  const nodes = [0, 1, 2, 3].map((i) => {
    const a = i < 2 ? 0 : 0.65,
      c = Math.cos(a),
      s = Math.sin(a);
    return {
      position: [s / 0.65, 0.42 * (i % 2), (1 - c) / 0.65],
      gradientX: [c, 0, s],
      gradientY: [0, 1, 0],
      gradientZ: [-s, 0, c],
      fixed: Array<boolean>(12).fill(i < 2),
    };
  });
  const options = { nodes, elements: [{ ...element(2), nodes: [0, 2, 3, 1] }] };
  const d = createAncfShell(options),
    s = createSparseAncfShell(options);
  for (const p of rows) {
    const model = p[3]! < 0 ? d : s;
    if (!p[4]) {
      model.load.set(
        [0.27, -0.1, 0.8].map((x) => p[5]! * x),
        24
      );
      model.load.set(
        [0.16, 0.19, 1.1].map((x) => p[5]! * x),
        36
      );
      const opts = { absoluteTolerance: 1e-9, relativeTolerance: 1e-10 };
      if (model.type === 'ancf-shell') solveAncfShell(model, { ...opts, steps: 3 });
      else stepSparseAncfShell(model, 0.006, opts);
    }
    const start = 24 + 12 * p[4]!;
    expect(peak(model.displacement.slice(start, start + 12), p.slice(6, 18))).toBeLessThan(1e-9);
    expect(peak(model.velocity.slice(start, start + 12), p.slice(18))).toBeLessThan(1e-8);
  }
}, 30000);
