import { it, expect } from 'bun:test';
import {
  createAncfShell,
  createSparseAncfShell,
  ancfShellPoint,
  ancfShellResultant,
  ancfShellContactResponse,
  sparseAncfShellContactResponse,
  closestAncfShell,
  solveAncfShell,
  solveSparseAncfShell,
  stepAncfShell,
  stepSparseAncfShell,
  stepAdaptive,
  serializeContinuum,
  loadContinuum,
  type AncfShellOptions,
  type AncfShellSphere,
  type AncfShellSphereContact,
} from '../src/index';

const square = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
function scene(
  center: number[],
  config: Partial<AncfShellSphereContact> = {},
  sphere: Partial<AncfShellSphere> = {},
  arch = 0,
  fixed = true
): AncfShellOptions {
  return {
    nodes: square.map(([x, y]) => ({
      position: [x, y, 0],
      gradientX: [1, 0, arch * (1 - 2 * x)],
      gradientY: [0, 1, 0],
      gradientZ: [0, 0, 1],
      fixed: Array<boolean>(12).fill(fixed),
    })),
    elements: [
      {
        nodes: [0, 1, 2, 3],
        lengthX: 1,
        lengthY: 1,
        layers: [{ density: 40, thickness: 0.05, young: 60000, poisson: 0.2 }],
      },
    ],
    sphereContact: {
      spheres: [{ center, radius: 0.025, ...sphere }],
      normalStiffness: 5000,
      ...config,
    },
  };
}
const max = (v: ArrayLike<number>) => Math.max(...Array.from(v, Math.abs));
const error = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  max(Array.from(a, (x, i) => x - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((sum, x, i) => sum + x * b[i]!, 0);
it('detects a transverse load between coplanar corners on the curved Hermite material surface', () => {
  const x = 0.37,
    y = 0.65,
    z = 0.2 * x * (1 - x),
    a = 0.2 * (1 - 2 * x),
    h = 0.044 / Math.hypot(a, 1);
  const p = [x - a * h, y, z + h];
  const d = createAncfShell(scene(p, {}, {}, 0.2)),
    s = createSparseAncfShell(scene(p, { surface: 'triangles' }, {}, 0.2));
  const hit = closestAncfShell(d, p);
  expect(error(hit.position, [x, y, z])).toBeLessThan(1e-11);
  expect(hit.distance).toBeCloseTo(0.044, 11);
  const r = ancfShellContactResponse(d);
  expect(r.points[0]!.normalForce).toBeCloseTo(30, 8);
  expect(r.points[0]!.xi).toBeCloseTo(2 * x - 1, 11);
  expect(error(ancfShellPoint(d, 0, hit.xi, hit.eta).position, hit.position)).toBeLessThan(1e-11);
  expect(max(r.load.filter((_, i) => i < 48 && i % 12 >= 3))).toBeGreaterThan(1);
  expect(sparseAncfShellContactResponse(s).points).toHaveLength(0);
});
it('finds a global distance minimum in a parabolic trough by subdividing past the central maximum', () => {
  const d = createAncfShell(scene([0.2, 0.5, 0.03], {}, {}, -4));
  // z=4(x-.5)^2-1, point above its minimum by .35 m.
  const x = Math.sqrt((8 * 0.35 - 1) / 32),
    z = 4 * x * x - 1;
  const foot = closestAncfShell(d, [0.5, 0.47, -0.65]);
  expect(Math.abs(foot.position[0]! - 0.5)).toBeCloseTo(x, 10);
  expect(foot.position[1]).toBeCloseTo(0.47, 11);
  expect(foot.position[2]).toBeCloseTo(z, 10);
  expect(foot.distance).toBeCloseTo(Math.hypot(x, z + 0.65), 11);
});
it('applies the pressure-energy derivative on the actual top face, including the thickness gradient', () => {
  const d = createAncfShell(
    scene([0.28, 0.37, 0.043], { zeta: 1, surfaceRadius: 0, law: 'hertz' })
  );
  const r = ancfShellContactResponse(d),
    p = r.points[0]!;
  expect(p.depth).toBeCloseTo(0.007, 12);
  expect(p.position[2]).toBeCloseTo(0.025, 13);
  expect(r.pressureEnergy).toBeCloseTo((5000 * 0.007 ** 2.5) / 2.5, 12);
  expect(Math.abs(r.load[11]!)).toBeGreaterThan(1e-3);
  const dir = d.rest.map((_, i) => Math.sin(0.59 * i));
  const E = (a: number) =>
    ancfShellContactResponse(
      d,
      dir.map((x) => a * x)
    ).pressureEnergy;
  expect(-(E(1e-7) - E(-1e-7)) / 2e-7).toBeCloseTo(dot(r.load, dir), 6);
  const skew = r.tangent.flatMap((row, i) => row.map((x, j) => x - r.tangent[j]![i]!));
  expect(max(skew)).toBeLessThan(1e-8);
});
it('conserves linear and angular resultants with slip and dissipates precisely the relative tangential power', () => {
  const s = createSparseAncfShell(
    scene(
      [0.32, 0.45, 0.044],
      { friction: 0.3, shearDamping: 7, normalDamping: 3 },
      { mass: 0.25, velocity: [2, -1, 0], angularVelocity: [0.3, -0.7, 1] }
    )
  );
  const r = sparseAncfShellContactResponse(s, s.displacement, 0.001);
  const net = ancfShellResultant(s, r.load, [0.2, -0.7, 0.9]);
  expect(max(net.force)).toBeLessThan(1e-10);
  expect(max(net.moment)).toBeLessThan(1e-10);
  expect(r.points[0]!.sliding).toBe(true);
  expect(Math.hypot(...r.points[0]!.force.slice(0, 2))).toBeCloseTo(0.3 * 30, 10);
  expect(r.frictionPower).toBeGreaterThan(0);
  expect(dot(s.velocity, r.load)).toBeCloseTo(-r.frictionPower, 9);
});
it('differentiates the implicit normal, stick and slip laws on curved faces, edges and corners', () => {
  const h = 0.003;
  for (const [surface, point, arch, mu] of [
    ['hermite', [0.42, 0.33, 0.081], 0.16, 1.1],
    ['hermite', [-0.016, 0.46, 0.04], 0.1, 0.08],
    ['hermite', [-0.01, -0.008, 0.043], 0, 0.12],
    ['triangles', [0.41, 0.29, 0.045], 0.1, 0.05],
    ['triangles', [1.012, 0.56, 0.042], 0, 0.6],
  ] as const) {
    const options = scene(
      [...point],
      {
        surface,
        law: 'hertz',
        friction: mu,
        normalDamping: 5,
        shearDamping: 22,
        shearStiffness: 1700,
      },
      { mass: 0.25 },
      arch
    );
    const d = createAncfShell(options),
      s = createSparseAncfShell(options);
    const u = s.rest.map((_, i) => 0.0005 * Math.sin(i)),
      v = u.map((_, i) => 0.35 * Math.cos(0.21 * i)),
      dir = Array.from(u, (_, i) => Math.sin(i * 0.56));
    const a = ancfShellContactResponse(d, u, h, v),
      b = sparseAncfShellContactResponse(s, u, h, v);
    expect(a.points).toHaveLength(1);
    expect(error(a.load, b.load)).toBeLessThan(1e-10);
    const probe = (t: number) =>
      ancfShellContactResponse(
        d,
        u.map((x, i) => x + t * dir[i]!),
        h,
        v.map((x, i) => x + (t * dir[i]!) / h)
      ).load;
    const eps = 2e-7,
      p = probe(eps),
      q = probe(-eps);
    const difference = p.map((value, i) => (value - q[i]!) / (2 * eps));
    const exact = a.tangent.map((row) => dot(row, dir));
    expect(error(exact, b.tangent.matvec(dir))).toBeLessThan(1e-8);
    expect(error(exact, difference) / max(exact)).toBeLessThan(5e-7);
  }
}, 30000);
it('balances a guided sphere against a fixed panel under a variable applied force in JSON and YAML', () => {
  for (const type of ['ancf-shell', 'sparse-ancf-shell'] as const) {
    const options = scene(
      [0.29, 0.42, 0.046],
      {},
      { mass: 0.25, fixed: [true, true, false, true, true, true], load: [0, 0, -8, 0, 0, 0] }
    );
    const format = type === 'ancf-shell' ? 'yaml' : 'json';
    const s = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
    if (s.type !== 'ancf-shell' && s.type !== 'sparse-ancf-shell') throw Error(s.type);
    expect(s.sphereContact!.spheres[0]!.dof).toBe(48);
    expect(s.totalMass).toBeCloseTo(2.25, 12);
    expect(s.massMatrix.get(51, 51)).toBeCloseTo(0.4 * 0.25 * 0.025 ** 2, 12);
    for (const force of [8, 15, 2]) {
      s.load[50] = -force;
      if (s.type === 'ancf-shell') solveAncfShell(s, { steps: 2 });
      else solveSparseAncfShell(s, { steps: 2 });
      expect(s.displacement[50]! + 0.046).toBeCloseTo(0.05 - force / 5000, 10);
      const reaction = ancfShellResultant(s);
      expect(reaction.force[2]).toBeCloseTo(force, 8);
      expect(error(reaction.moment, [0.42 * force, -0.29 * force, 0])).toBeLessThan(1e-8);
    }
  }
}, 30000);
it('resolves a massive probe and deforming plate simultaneously with the consistent inertia', () => {
  const options = scene([0.3, 0.54, 0.044], { surface: 'hermite' }, { mass: 0.3 }, 0, false);
  const d = createAncfShell(options),
    s = createSparseAncfShell(options);
  const dt = 0.0004;
  stepAncfShell(d, dt);
  stepSparseAncfShell(s, dt);
  expect(error(s.displacement, d.displacement)).toBeLessThan(1e-10);
  expect(s.velocity[50]).toBeGreaterThan(0);
  expect(max(s.velocity.subarray(0, 48))).toBeGreaterThan(0.01);
  const momentum = Float64Array.from(s.massMatrix.matvec(Array.from(s.velocity)));
  const balance = ancfShellResultant(s, momentum);
  expect(max(balance.force)).toBeLessThan(1e-10);
  expect(max(balance.moment)).toBeLessThan(1e-10);
}, 30000);
it('tracks an analytical contact oscillator with adaptive stepping and rolls back rejected sweeps', () => {
  const s = createSparseAncfShell(scene([0.5, 0.34, 0.044], {}, { mass: 0.25 }));
  const h = 0.0001,
    w = Math.sqrt(5000 / 0.25);
  expect(() => stepAdaptive(s, h, { method: 'sdirk2' })).toThrow(/backward Euler/);
  const result = stepAdaptive(s, h, {
    relativeTolerance: 0.001,
    displacementTolerance: 1e-7,
    velocityTolerance: 1e-5,
  });
  expect(result.method).toBe('backward-euler');
  expect(s.displacement[50]).toBeCloseTo(0.006 * (1 - Math.cos(w * h)), 6);
  expect(s.velocity[50]).toBeCloseTo(0.006 * w * Math.sin(w * h), 4);
  for (const surface of ['triangles', 'hermite'] as const) {
    const m = createAncfShell(scene([0.33, 0.44, 0.08], { surface }));
    m.prescribed[50] = -0.16;
    const before = [m.time, m.displacement.slice(), m.velocity.slice(), m.reaction.slice()];
    expect(() => stepAncfShell(m, 0.001)).toThrow(/swept/);
    expect([m.time, m.displacement, m.velocity, m.reaction]).toEqual(before);
  }
}, 30000);
it('rejects ambiguous or invalid contact data and excessive penetration', () => {
  const p = [0.5, 0.4, 0.04];
  for (const invalid of [
    { normalStiffness: 0 },
    { friction: 0.2 },
    { surfaceRadius: -0.1 },
    { surface: 'triangles' as const, zeta: 1 },
    { maxPenetrationFraction: 1 },
  ])
    expect(() => createAncfShell(scene(p, invalid))).toThrow();
  for (const bad of [
    { fixed: Array<boolean>(6).fill(false) },
    { mass: -1 },
    { elements: [1] },
    { radius: NaN },
  ])
    expect(() => createAncfShell(scene(p, {}, bad))).toThrow();
  const s = createAncfShell(scene([0.5, 0.4, 0.0001]));
  expect(() => ancfShellContactResponse(s)).toThrow(/penetration/);
});
it('combines several probes, respects element filters and resolves a mesh seam only once', () => {
  const first = scene([0.2, 0.3, 0.044]);
  const panel = first.elements[0]!;
  const s = createSparseAncfShell({
    nodes: [...first.nodes, first.nodes[1]!, first.nodes[2]!].map((n, i) =>
      i < 4 ? n : { ...n, position: [2, i - 4, 0] }
    ),
    elements: [panel, { ...panel, nodes: [1, 4, 5, 2] }],
    sphereContact: {
      normalStiffness: 5000,
      spheres: [
        { center: [1, 0.4, 0.044], radius: 0.025 },
        { center: [1.3, 0.3, -0.046], radius: 0.025, mass: 0.3, elements: [1] },
        { center: [1.5, 0.7, 0.048], radius: 0.025, elements: [0] },
      ],
    },
  });
  const r = sparseAncfShellContactResponse(s);
  expect(r.points.map((p) => p.sphere)).toEqual([0, 1]);
  expect(r.load[74]).toBeCloseTo(30, 9);
  expect(r.load[80]).toBeCloseTo(-20, 9);
  expect(r.load[86]).toBe(0);
  expect(closestAncfShell(s, [1.8, 0.2, 0]).element).toBe(1);
  expect(closestAncfShell(s, [1.8, 0.2, 0], [0]).distance).toBeCloseTo(0.8, 10);
  expect(max(ancfShellResultant(s, r.load).moment)).toBeLessThan(1e-10);
  const c = createSparseAncfShell(
    scene([0.3, 0.5, 0.046], { friction: 0.2, shearStiffness: 5000 })
  );
  expect(() => stepAdaptive(c, 0.001)).toThrow(/fixed time/);
});
