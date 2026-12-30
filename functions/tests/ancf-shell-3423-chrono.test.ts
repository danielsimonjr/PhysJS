import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createAncfShell,
  createSparseAncfShell,
  ancfShellTiedPoint,
  ancfShellResultant,
  ancfShellPointLoad,
  sparseAncfShellResponse,
  solveAncfShell,
  stepSparseAncfShell,
  type AncfShellElement,
  type AncfShell3423Node,
} from '../src/index';

function read(name: string) {
  return readFileSync(new URL('fixtures/chrono-3423-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(',').map(Number));
}
const peak = (a: ArrayLike<number>) => Math.max(...Array.from(a, Math.abs));
function err(a: ArrayLike<number>, b: ArrayLike<number>) {
  expect(a.length).toBe(b.length);
  return peak(Array.from(a, (x, i) => x - b[i]!));
}
const iso = { young: 2.1e6, poisson: 0.26, density: 1200 };
function element(law: number, nodes: number[], lengthX = 1): AncfShellElement {
  const lower = {
    thickness: 0.018,
    density: 1550,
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
  return {
    nodes,
    lengthX,
    lengthY: 0.42,
    formulation: 'chrono-10',
    layers:
      law === 2
        ? [lower, { ...iso, thickness: 0.042 }]
        : [{ ...iso, thickness: 0.06, alphaDamp: 0.004 }],
  };
}
function components(M: number[][], scale: number) {
  return [M[0]![0]!, M[1]![1]!, scale * M[0]![1]!, M[2]![2]!, scale * M[0]![2]!, scale * M[1]![2]!];
}
it('matches Chrono 10 tied fields and measures native force derivatives on moved cylindrical and distorted 3423 panels', () => {
  for (const shape of [2, 3])
    for (const law of [2, 4]) {
      const match = (r: number[]) => r[0] === shape && r[1] === law;
      const rows = read('fields').filter(match);
      expect(rows).toHaveLength(8);
      const nodes = [0, 1, 2, 3].map((i) => ({
        position: rows[2 * i]!.slice(4, 7),
        gradientZ: rows[2 * i + 1]!.slice(4, 7),
      }));
      const s = createSparseAncfShell({
        family: '3423',
        nodes,
        elements: [element(law, [0, 1, 2, 3])],
        gravity: [0.51, -0.27, -9.81],
      });
      const field = (i: number) => rows.flatMap((r) => r.slice(i, i + 3));
      s.displacement.set(field(7));
      s.velocity.set(field(10));
      const du = Array.from({ length: 24 }, (_, i) => Math.cos(0.193 * (i + 1)));
      const r = sparseAncfShellResponse(s);
      expect(err(s.massMatrix.matvec(du), field(22))).toBeLessThan(1e-11);
      expect(err(s.load, field(25))).toBeLessThan(1e-10);
      const resultant = ancfShellResultant(s, r.internal);
      expect(peak(resultant.force)).toBeLessThan(1e-9);
      expect(peak(resultant.moment)).toBeLessThan(1e-9);
      if (shape === 2) {
        expect(err(r.internal, field(13))).toBeLessThan(1e-7);
        // Chrono's reported K and R differ from centered differences of
        // ComputeInternalForces along the same direction with h=1e−5.
        expect(err(field(16), field(28))).toBeGreaterThan(4000);
        if (law === 4) expect(err(field(19), field(31))).toBeGreaterThan(30);
        expect(err(r.tangent.matvec(du), field(28))).toBeLessThan(0.001);
        expect(err(r.dampingMatrix.matvec(du), field(31))).toBeLessThan(1e-6);
      } else {
        // The native warped control also has a nonzero net internal force.
        const native = ancfShellResultant(s, Float64Array.from(field(13)));
        expect(peak(native.force)).toBeGreaterThan(0.006);
        expect(err(r.internal, field(13))).toBeLessThan(14);
      }
      const points = read('points').filter(match);
      expect(points).toHaveLength(law === 2 ? 4 : 2);
      for (const p of points) {
        const tied = ancfShellTiedPoint(s, 0, p[3]!, p[4]!, p[5]!, p[6]!);
        expect(err(components(tied.strain, 2), p.slice(7, 13))).toBeLessThan(1e-12);
        expect(err(components(tied.stress, 1), p.slice(13, 19))).toBeLessThan(1e-7);
      }
      for (const p of read('load').filter(match)) {
        const load = ancfShellPointLoad(s, 0, p[2]!, p[3]!, p[4]!, [1, 0, 0]);
        expect(
          err(
            load.filter((_, i) => i % 3 === 0),
            p.slice(6)
          )
        ).toBeLessThan(1e-13);
      }
    }
}, 30000);
it('follows a native multilayer equilibrium reversal and a damped cantilever trajectory with two curved 3423 panels', () => {
  const nodes: AncfShell3423Node[] = [];
  for (const x of [0, 0.5, 1])
    for (const y of [0, 0.42]) {
      const t = Math.sin(0.65 * x),
        c = Math.cos(0.65 * x);
      nodes.push({
        position: [t / 0.65, y, (1 - c) / 0.65],
        gradientZ: [-t, 0, c],
        fixed: Array<boolean>(6).fill(!x),
      });
    }
  const options = (law: number) => ({
    family: '3423' as const,
    nodes,
    elements: [0, 2].map((i) => element(law, [i, i + 2, i + 3, i + 1], 0.5)),
  });
  const d = createAncfShell(options(2)),
    s = createSparseAncfShell(options(4));
  const rows = read('motion');
  expect(rows).toHaveLength(22);
  for (const r of rows) {
    const model = r[1] === 2 ? d : s;
    if (!r[4]) {
      model.load.set(
        [0.27, -0.1, 0.8].map((x) => x * r[5]!),
        24
      );
      model.load.set(
        [0.16, 0.19, 1.1].map((x) => x * r[5]!),
        30
      );
      const opts = { absoluteTolerance: 1e-9, relativeTolerance: 1e-10 };
      if (model.type === 'ancf-shell') solveAncfShell(model, { ...opts, steps: 3 });
      else stepSparseAncfShell(model, 0.006, opts);
    }
    const i = 24 + 6 * r[4]!;
    expect(err(model.displacement.slice(i, i + 6), r.slice(6, 12))).toBeLessThan(1e-8);
    expect(err(model.velocity.slice(i, i + 3), r.slice(12, 15))).toBeLessThan(3e-8);
    expect(err(model.velocity.slice(i + 3, i + 6), r.slice(15, 18))).toBeLessThan(2e-7);
  }
}, 30000);
