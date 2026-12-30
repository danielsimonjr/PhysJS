import { readFileSync } from 'node:fs';
import { it, expect } from 'bun:test';
import {
  createSparseAncfShell,
  createAncfShell,
  ancfShellLoadResponse,
  sparseAncfShellLoadResponse,
  solveAncfShell,
  stepSparseAncfShell,
  type AncfShellElement,
  type AncfShellSurfaceLoad,
} from '../src/index';

function data(name: string) {
  return readFileSync(new URL('fixtures/chrono-3443-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
}
function error(a: ArrayLike<number>, b: number[]) {
  expect(a.length).toBe(b.length);
  return Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)));
}
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const field: AncfShellSurfaceLoad = {
  element: 0,
  order: 4,
  traction: corners.map(([x, y]) => [
    2 + 3 * x + 4 * y,
    2 - 3 * y + 5 * x * y,
    5 * x - 2 * x * y + 6,
  ]),
  couple: corners.map(([x, y]) => [
    0.2 * x + 0.08 * y,
    -0.3 + 0.11 * x * y,
    0.07 - 0.03 * x + 0.06 * y,
  ]),
};
const iso = { density: 1200, young: 2.1e6, poisson: 0.26 };
function panel(angled: boolean): AncfShellElement {
  return {
    nodes: [0, 1, 2, 3],
    lengthX: 1,
    lengthY: 0.42,
    formulation: 'chrono-10',
    pressureOrder: angled ? 4 : 1,
    midsurfaceOffset: angled ? 0.009 : 0,
    layers: angled
      ? [
          {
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
          },
          { ...iso, thickness: 0.042 },
        ]
      : [{ ...iso, thickness: 0.06 }],
  };
}
it('matches native ChLoaderPressure and the combined bilinear force and couple projection', () => {
  const fields = data('loads');
  expect(fields).toHaveLength(32);
  for (const angled of [true, false]) {
    const rows = fields.filter((r) => r[0] === (angled ? 2 : 0));
    const nodes = [0, 1, 2, 3].map((i) => {
      const get = (k: number) => rows[4 * i + k]!.slice(5, 8);
      return { position: get(0), gradientX: get(1), gradientY: get(2), gradientZ: get(3) };
    });
    const s = createSparseAncfShell({
      nodes,
      elements: [{ ...panel(angled), followerPressure: 37.5 }],
      surfaceLoads: angled ? [{ ...field, scale: 3.75 }] : [],
    });
    const vec = (k: number) => rows.flatMap((r) => r.slice(k, k + 3));
    s.displacement.set(vec(8));
    const a = sparseAncfShellLoadResponse(s);
    const du = Array.from(s.rest, (_, i) => Math.cos(0.193 * (i + 1)));
    expect(error(a.force, vec(11))).toBeLessThan(1e-11);
    expect(error(a.tangent.matvec(du), vec(14))).toBeLessThan(1e-7);
  }
});
it('matches reversed statics with trailing clamps and Chrono active row packing in a transient', () => {
  const motion = data('tip');
  expect(motion).toHaveLength(208);
  let packingGap = 0;
  for (const leading of [false, true]) {
    const nodes = corners.map(([x, y]) => {
      const a = x < 0 ? 0 : 0.65,
        c = Math.cos(a),
        s = Math.sin(a);
      return {
        position: [s / 0.65, y < 0 ? 0 : 0.42, (1 - c) / 0.65],
        gradientX: [c, 0, s],
        gradientY: [0, 1, 0],
        gradientZ: [-s, 0, c],
        fixed: Array<boolean>(12).fill(leading ? x < 0 : y > 0),
      };
    });
    const options = { nodes, elements: [panel(true)], surfaceLoads: [field] };
    const s = leading
      ? createSparseAncfShell({ ...options, loadAssembly: 'chrono-10' })
      : createAncfShell(options);
    const rows = motion.filter((r) => r[6] === (leading ? 1 : 2));
    for (let i = 0; i < rows.length; i += 16) {
      const stage = rows.slice(i, i + 16);
      const vec = (k: number) => stage.flatMap((r) => r.slice(k, k + 3));
      const scale = stage[0]![5]!;
      s.followerPressure[0] = 10 * scale;
      s.surfaceScale[0] = scale;
      const opts = { absoluteTolerance: 1e-9, relativeTolerance: 1e-10 };
      if (s.type === 'ancf-shell') solveAncfShell(s, { ...opts, steps: 3 });
      else stepSparseAncfShell(s, 0.006, opts);
      const load =
        s.type === 'ancf-shell' ? ancfShellLoadResponse(s) : sparseAncfShellLoadResponse(s);
      const raw = vec(16),
        active = vec(19);
      const reaction = vec(13).map((v, j) =>
        s.free.includes(j) ? 0 : v + (leading ? 0 : active[j]! - raw[j]!)
      );
      expect(error(s.displacement, vec(7))).toBeLessThan(1e-8);
      expect(error(s.velocity, vec(10))).toBeLessThan(1e-8);
      expect(error(s.reaction, reaction)).toBeLessThan(1e-6);
      expect(error(load.force, leading ? active : raw)).toBeLessThan(1e-8);
      for (const j of s.free) {
        const gap = Math.abs(raw[j]! - active[j]!);
        if (leading) packingGap = Math.max(packingGap, gap);
        else expect(gap).toBe(0);
      }
    }
  }
  expect(packingGap).toBeGreaterThan(0.1);
}, 30000);
