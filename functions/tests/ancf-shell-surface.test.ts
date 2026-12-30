import { it, expect } from 'bun:test';
import {
  createAncfShell,
  createSparseAncfShell,
  ancfShellLoadResponse,
  sparseAncfShellLoadResponse,
  ancfShellResultant,
  solveAncfShell,
  solveSparseAncfShell,
  stepSparseAncfShell,
  stepAncfShell,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type AncfShellElement,
  type AncfShellOptions,
  type AncfShellSurfaceLoad,
} from '../src/index';

const L = 1.25,
  W = 0.6,
  t = 0.08,
  rho = 800,
  layer = { young: 2e6, poisson: 0.28, density: rho, thickness: t };
const coords = [
  [0, 0],
  [L, 0],
  [L, W],
  [0, W],
] as const;
function panel(
  element: Partial<AncfShellElement> = {},
  surfaceLoads: readonly AncfShellSurfaceLoad[] = [],
  clamp = false
): AncfShellOptions {
  return {
    nodes: coords.map(([x, y]) => ({
      position: [x, y, 0],
      gradientX: [1, 0, 0],
      gradientY: [0, 1, 0],
      gradientZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(clamp && x === 0),
    })),
    elements: [{ nodes: [0, 1, 2, 3], lengthX: L, lengthY: W, layers: [layer], ...element }],
    surfaceLoads,
  };
}
const cross = (a: number[], b: number[]) =>
  [0, 1, 2].map((i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return a[j]! * b[k]! - a[k]! * b[j]!;
  });
function error(a: ArrayLike<number>, b: ArrayLike<number>) {
  return Math.max(...Array.from(a, (x, i) => Math.abs(x - b[i]!)));
}
const zeros = [0, 0, 0];
it('separates the geometric normal, thickness gradient and current or reference area', () => {
  for (const pressureNormal of ['geometric', 'director'] as const)
    for (const pressureArea of ['current', 'reference'] as const) {
      const s = createAncfShell(panel({ followerPressure: 17, pressureNormal, pressureArea }));
      const director = [0.33, -0.15, 1];
      for (let i = 0; i < 48; i += 3) {
        const [x, , z] = s.rest.slice(i, i + 3);
        s.displacement.set([0.12 * x! + 0.33 * z!, -0.15 * z!, 0.28 * x!], i);
      }
      const area = [-0.28, 0, 1.12];
      const measure = W * L * (pressureArea === 'reference' ? 1 : Math.hypot(...area));
      const n = pressureNormal === 'geometric' ? area : director;
      const expected = n.map((x) => (x * 17 * measure) / Math.hypot(...n));
      const p = ancfShellResultant(s, ancfShellLoadResponse(s).force);
      expect(error(p.force, expected)).toBeLessThan(1e-12);
      expect(
        error(p.moment, cross([(1.12 * L) / 2, W / 2, (0.28 * L) / 2], expected))
      ).toBeLessThan(1e-12);
    }
});
it('integrates nonuniform eccentric tractions and pure couples with the correct resultant and arm', () => {
  const pressure = [14, -4, 30, 10],
    traction = [
      [8, 1, 0],
      [3, 2, -5],
      [-4, 1, 4],
      [2, -3, 7],
    ];
  const couple = [0.8, -0.7, 0.43],
    about = [0.2, 0.3, -0.1];
  const s = createAncfShell(
    panel({ midsurfaceOffset: 0.02 }, [{ element: 0, zeta: 1, pressure, traction, couple }])
  );
  const expected = zeros.slice(),
    moment = zeros.slice();
  for (const [i, [x, y]] of coords.entries()) {
    const f = traction[i]!.map((value, k) => value + (k === 2 ? pressure[i]! : 0));
    const arm = [(x + L) / 3, (y + W) / 3, 0.02 + t / 2].map((v, k) => v - about[k]!);
    const m = cross(arm, f);
    for (const k of [0, 1, 2]) {
      expected[k]! += (f[k]! * L * W) / 4;
      moment[k]! += ((m[k]! + couple[k]!) * L * W) / 4;
    }
  }
  const p = ancfShellResultant(s, ancfShellLoadResponse(s).force, about);
  expect(error(p.force, expected)).toBeLessThan(1e-12);
  expect(error(p.moment, moment)).toBeLessThan(1e-12);
  s.surfaceScale[0] = -0.5;
  const q = ancfShellResultant(s, ancfShellLoadResponse(s).force, about);
  expect(
    error(
      q.moment,
      moment.map((x) => -0.5 * x)
    )
  ).toBeLessThan(1e-12);
});
const surface: AncfShellSurfaceLoad = {
  element: 0,
  zeta: 0.8,
  pressure: [8, -3, 7, 5],
  traction: [1, 2, -2],
  couple: [
    [0.1, 0, 0.2],
    [0.15, 0.06, -0.1],
    [0, 0.23, -0.1],
    [0.21, 0.1, 0.3],
  ],
};
it('differentiates area, pressure direction and inverse-gradient couple transfer for every DOF', () => {
  const setup = panel(
    { followerPressure: 24 },
    [surface, { ...surface, zeta: -0.8, normal: 'director', area: 'reference', scale: -0.23 }],
    true
  );
  for (const loadAssembly of ['consistent', 'chrono-10'] as const) {
    const d = createAncfShell({ ...setup, loadAssembly }),
      s = createSparseAncfShell({ ...setup, loadAssembly });
    const u = d.rest.map((_, i) => 0.035 * Math.sin(i * 0.53));
    const a = ancfShellLoadResponse(d, u),
      b = sparseAncfShellLoadResponse(s, u);
    expect(error(a.force, b.force)).toBeLessThan(1e-12);
    const h = 1e-6;
    let worst = 0,
      skew = 0,
      gap = 0;
    for (let j = 0; j < 48; j++) {
      const sample = (delta: number) => {
        const x = u.slice();
        x[j]! += delta;
        return ancfShellLoadResponse(d, x).force;
      };
      const left = sample(-h),
        right = sample(h);
      for (let i = 0; i < 48; i++) {
        const exact = a.tangent[i]![j]!;
        worst = Math.max(worst, Math.abs(exact - (right[i]! - left[i]!) / (2 * h)));
        skew = Math.max(skew, Math.abs(exact - a.tangent[j]![i]!));
        gap = Math.max(gap, Math.abs(exact - b.tangent.get(i, j)));
      }
    }
    expect(worst).toBeLessThan(5e-8);
    expect(skew).toBeGreaterThan(0.1);
    expect(gap).toBeLessThan(1e-11);
  }
}, 30000);
it('matches exact full-surface integration at fifth order and detects one-point hourglass loading', () => {
  const u = Float64Array.from({ length: 48 }, (_, i) => 0.09 * Math.cos(0.43 * i));
  function result(order: 1 | 5 | 7) {
    const s = createAncfShell(
      panel({}, [{ element: 0, order, pressure: [8, 4, -6, 2], zeta: -1 }])
    );
    return ancfShellLoadResponse(s, u);
  }
  const a = result(1),
    b = result(5),
    c = result(7);
  expect(error(a.force, b.force)).toBeGreaterThan(0.01);
  expect(error(c.force, b.force)).toBeLessThan(1e-12);
  expect(error(c.tangent.flat(), b.tangent.flat())).toBeLessThan(1e-11);
});
it('holds equilibrium in both force and moment through a nonlinear load reversal and unloading', () => {
  const setup = panel({ followerPressure: 8 }, [surface], true);
  const s = createSparseAncfShell(setup),
    d = createAncfShell(setup);
  const opts = { steps: 2, relativeTolerance: 1e-10, absoluteTolerance: 1e-9 };
  for (const f of [1, -0.35, 0]) {
    s.followerPressure[0] = d.followerPressure[0] = 8 * f;
    s.surfaceScale[0] = d.surfaceScale[0] = f;
    solveAncfShell(d, opts);
    solveSparseAncfShell(s, opts);
    expect(error(s.displacement, d.displacement)).toBeLessThan(1e-10);
    expect(error(s.reaction, d.reaction)).toBeLessThan(1e-8);
    const { force } = sparseAncfShellLoadResponse(s);
    const net = ancfShellResultant(
      s,
      s.reaction.map((x, i) => x + force[i]!)
    );
    expect(error(net.force, zeros)).toBeLessThan(5e-8);
    expect(error(net.moment, zeros)).toBeLessThan(5e-8);
    expect(s.previousFollowerPressure[0]).toBe(8 * f);
    expect(d.previousSurfaceScale[0]).toBe(f);
  }
  expect(Math.max(...s.displacement.map(Math.abs))).toBeLessThan(1e-8);
}, 30000);
it('balances constrained dynamic reactions against externally applied and consistent inertial loads', () => {
  const s = createSparseAncfShell(panel({ followerPressure: 8 }, [surface], true));
  const h = 0.006;
  for (const f of [1, -0.5, 0]) {
    s.followerPressure[0] = 8 * f;
    s.surfaceScale[0] = f;
    const v = s.velocity.slice();
    stepSparseAncfShell(s, h, { relativeTolerance: 1e-10, absoluteTolerance: 1e-9 });
    const inertia = s.massMatrix.matvec(Array.from(s.velocity, (x, i) => (x - v[i]!) / h));
    const p = sparseAncfShellLoadResponse(s);
    const net = ancfShellResultant(
      s,
      s.reaction.map((x, i) => x + p.force[i]! - inertia[i]!)
    );
    expect(error(net.force, zeros)).toBeLessThan(2e-8);
    expect(error(net.moment, zeros)).toBeLessThan(2e-8);
  }
}, 30000);
it('preserves uniform pressure acceleration and commits only accepted adaptive loads', () => {
  const inputs = panel({ followerPressure: 24 }, [{ element: 0, pressure: 8, scale: 0.5 }]);
  const s = createSparseAncfShell(inputs),
    d = createAncfShell(inputs);
  const h = 0.003,
    a = 28 / (rho * t);
  stepAdaptive(s, h);
  stepAncfShell(d, h);
  for (const i of [2, 14, 26, 38]) {
    expect(s.velocity[i]).toBeCloseTo(h * a, 10);
    expect(s.displacement[i]).toBeCloseTo(0.5 * h * h * a, 11);
    expect(d.velocity[i]).toBeCloseTo(h * a, 10);
    expect(d.displacement[i]).toBeCloseTo(h * h * a, 11);
  }
  expect(s.previousFollowerPressure[0]).toBe(24);
  expect(s.previousSurfaceScale[0]).toBe(0.5);
  const before = () => [
    s.time,
    s.reaction.slice(),
    s.displacement.slice(),
    s.velocity.slice(),
    s.previousFollowerPressure.slice(),
    s.previousSurfaceScale.slice(),
  ];
  const original = before();
  s.followerPressure[0] = -31;
  s.surfaceScale[0] = -2;
  expect(() => stepAdaptive(s, h, { initialStep: h / 2, maxAttempts: 1 })).toThrow();
  expect(before()).toEqual(original);
  s.surfaceScale[0] = NaN;
  expect(() => stepSparseAncfShell(s, h)).toThrow();
  expect(before()).toEqual(original);
}, 30000);
it('retains accepted load targets through a rejected nonlinear solve and validates the controls', () => {
  const options = panel({ pressureOrder: 3, followerPressure: 2 }, [surface], true);
  for (const type of ['ancf-shell', 'sparse-ancf-shell'] as const) {
    const format = type === 'ancf-shell' ? 'json' : 'yaml';
    const s = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
    if (s.type !== 'ancf-shell' && s.type !== 'sparse-ancf-shell') throw Error(s.type);
    expect(s.followerPressure[0]).toBe(2);
    expect(s.surfaceScale[0]).toBe(1);
    const solve = (maxIterations: number) =>
      s.type === 'ancf-shell'
        ? solveAncfShell(s, { maxIterations })
        : solveSparseAncfShell(s, { maxIterations });
    solve(25);
    const pos = s.displacement.slice();
    s.followerPressure[0] = 100;
    s.surfaceScale[0] = 3;
    expect(() => solve(1)).toThrow();
    expect(s.displacement).toEqual(pos);
    expect(s.previousSurfaceScale[0]).toBe(1);
    expect(s.previousFollowerPressure[0]).toBe(2);
  }
  for (const bad of [
    { element: 5 },
    { zeta: 1.1 },
    { pressure: [1, 2, 3] },
    { order: 6 },
    { area: 'none' },
    { normal: 'ref' },
    { scale: NaN },
    { couple: [1, 2] },
    { traction: [1, 2, 3, 4] },
  ]) {
    expect(() =>
      createAncfShell(panel({}, [{ ...surface, ...bad } as AncfShellSurfaceLoad]))
    ).toThrow();
  }
  const nodes = options.nodes.map((n) => ({
    ...n,
    fixed: Array.from({ length: 12 }, (_, i) => i < 3),
  }));
  expect(() => createAncfShell({ ...options, nodes, loadAssembly: 'chrono-10' })).toThrow(
    /whole-node/
  );
  expect(() => createAncfShell(panel({}, [{ element: 0 }]))).toThrow();
}, 30000);
