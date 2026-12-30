import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createAncfShell,
  createSparseAncfShell,
  ancfShellContactResponse,
  sparseAncfShellContactResponse,
  ancfShellResultant,
  solveAncfShell,
  solveSparseAncfShell,
  stepSparseAncfShell,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type AncfShellOptions,
  type AncfShellSphere,
  type AncfShellSphereContact,
  type AncfShellPatches,
} from '../src/index';

const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
const peak = (a: ArrayLike<number>) => Math.max(...Array.from(a, Math.abs));
const diff = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  peak(Array.from(a, (v, i) => v - b[i]!));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a, (v, i) => v * b[i]!).reduce((s, v) => s + v, 0);
// Poses use exactly the reference support geometry. Each square is defined by
// its three material basis vectors, normal clearance and local witness at zero.
function setup(
  pose: number,
  sphere: Partial<AncfShellSphere> = {},
  contact: Partial<AncfShellSphereContact> = {},
  fixed = true
): AncfShellOptions {
  const nodes: AncfShellOptions['nodes'][number][] = [],
    elements: AncfShellOptions['elements'][number][] = [];
  function panel(
    x: number[],
    y: number[],
    z: number[],
    d: number,
    u: number,
    v: number,
    join = false
  ) {
    const ids = (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(([a, b], i) => {
      if (join && (i === 0 || i === 3)) return i === 0 ? 1 : 2;
      const position = x.map((c, k) => c * (a - u) + y[k]! * (b - v) - z[k]! * d);
      return (
        nodes.push({
          position,
          gradientX: x,
          gradientY: y,
          gradientZ: z,
          fixed: Array<boolean>(12).fill(fixed),
        }) - 1
      );
    });
    elements.push({
      nodes: ids,
      lengthX: 1,
      lengthY: 1,
      layers: [{ thickness: 0.05, density: 40, young: 60000, poisson: 0.2 }],
      formulation: 'chrono-10',
    });
  }
  if (pose === 0) panel(X, Y, Z, 0.045, 0.5, 0.5);
  if (pose === 1) {
    panel(X, Y, Z, 0.045, 1, 0.35);
    panel(X, Y, Z, 0.045, 0, 0.35, true);
  }
  if (pose === 2) {
    panel(X, Y, Z, 0.045, 0.32, 0.45);
    panel([-1, 0, 0], Y, [0, 0, -1], 0.044, 0.62, 0.55);
  }
  if (pose === 3) {
    panel([0.8, 0, -0.6], Y, [0.6, 0, 0.8], 0.045, 0.32, 0.45);
    panel([0.8, 0, 0.6], Y, [-0.6, 0, 0.8], 0.044, 0.62, 0.55);
  }
  if (pose === 4) {
    panel(X, Y, Z, 0.045, 0.32, 0.45);
    panel(Y, Z, X, 0.044, 0.62, 0.55);
    panel(Z, X, Y, 0.043, 0.27, 0.41);
  }
  return {
    nodes,
    elements,
    sphereContact: {
      spheres: [{ center: [0, 0, 0], radius: 0.025, patches: 'connected', ...sphere }],
      normalStiffness: 5000,
      ...contact,
    },
  };
}
it('sums independent supports, while default and selected subsets keep one nearest force', () => {
  const s = createSparseAncfShell(setup(4));
  const r = sparseAncfShellContactResponse(s);
  expect(r.points.map((p) => [p.patch, p.element])).toEqual([
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  expect(diff(r.load.subarray(144, 147), [30, 35, 25])).toBeLessThan(1e-10);
  expect(r.pressureEnergy).toBeCloseTo(2500 * (0.005 ** 2 + 0.006 ** 2 + 0.007 ** 2), 11);
  const resultant = ancfShellResultant(s, r.load, [1, -2, 3]);
  expect(peak(resultant.force)).toBeLessThan(1e-11);
  expect(peak(resultant.moment)).toBeLessThan(1e-10);
  const o = setup(4);
  const single = createAncfShell({
    ...o,
    sphereContact: { normalStiffness: 5000, spheres: [{ center: [0, 0, 0], radius: 0.025 }] },
  });
  const nearest = ancfShellContactResponse(single);
  expect(nearest.points.map((p) => p.element)).toEqual([2]);
  expect(nearest.points[0]!.patch).toBeUndefined();
  expect(diff(nearest.load.subarray(144, 147), [0, 35, 0])).toBeLessThan(1e-10);
  const chosen = createSparseAncfShell(setup(4, { elements: [2, 0] }));
  expect(sparseAncfShellContactResponse(chosen).points.map((p) => p.element)).toEqual([0, 2]);
  const explicit = createSparseAncfShell(setup(4, { patches: [[2, 0], [1]] }));
  expect(sparseAncfShellContactResponse(explicit).points.map((p) => p.element)).toEqual([2, 1]);
  const moved = explicit.displacement.slice();
  moved[145] = 0.01;
  moved[146] = 0.01;
  expect(sparseAncfShellContactResponse(explicit, moved).points.map((p) => p.patch)).toEqual([1]);
});
it('keeps a single reaction across a mesh seam unless explicitly split', () => {
  for (const surface of ['hermite', 'triangles'] as const) {
    const s = createSparseAncfShell(setup(1, {}, { surface }));
    for (const dx of [-0.019, -0.003, 0, 0.003, 0.019]) {
      s.displacement[72] = dx;
      const r = sparseAncfShellContactResponse(s);
      expect(r.points).toHaveLength(1);
      expect(r.points[0]!.patch).toBe(0);
      expect(diff(r.load.subarray(72, 75), [0, 0, 25])).toBeLessThan(1e-10);
    }
    const split = createSparseAncfShell(setup(1, { patches: [[1], [0]] }, { surface }));
    const r = sparseAncfShellContactResponse(split);
    expect(r.points.map((p) => p.element)).toEqual([1, 0]);
    expect(r.load[74]).toBeCloseTo(50, 10);
  }
});
it('recovers the exact dual-spring static response, pressure energy and support reactions through JSON/YAML', () => {
  for (const type of ['ancf-shell', 'sparse-ancf-shell'] as const) {
    const patches: AncfShellPatches = type === 'ancf-shell' ? 'connected' : [[0], [1]];
    const options = setup(2, { mass: 0.25, fixed: [true, true, false, true, true, true], patches });
    const format = type === 'ancf-shell' ? 'json' : 'yaml';
    const m = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
    if (m.type !== 'ancf-shell' && m.type !== 'sparse-ancf-shell') throw Error(m.type);
    for (const f of [5, -10, 15]) {
      m.load[98] = f;
      if (m.type === 'ancf-shell') solveAncfShell(m);
      else solveSparseAncfShell(m);
      const dz = (f - 5) / 10000;
      expect(m.displacement[98]).toBeCloseTo(dz, 10);
      const contact =
        m.type === 'ancf-shell' ? ancfShellContactResponse(m) : sparseAncfShellContactResponse(m);
      expect(contact.pressureEnergy).toBeCloseTo(
        2500 * ((0.005 - dz) ** 2 + (0.006 + dz) ** 2),
        10
      );
      expect(ancfShellResultant(m).force[2]).toBeCloseTo(-f, 8);
      const support = (i: number) =>
        [i, i + 12, i + 24, i + 36].reduce((sum, j) => sum + m.reaction[j + 2]!, 0);
      expect(support(0)).toBeCloseTo(5000 * (0.005 - dz), 8);
      expect(support(48)).toBeCloseTo(-5000 * (0.006 + dz), 8);
    }
  }
}, 30000);
it('uses the sum of both stiffnesses in adaptive and fixed-step squeeze motion and restores a rejected sweep', () => {
  const s = createSparseAncfShell(setup(2, { mass: 0.25, velocity: [0, 0, 0.12] }));
  const h = 0.00025;
  stepSparseAncfShell(s, h);
  const speed = (0.25 * 0.12 - 5 * h) / (0.25 + h * h * 10000);
  expect(s.velocity[98]).toBeCloseTo(speed, 9);
  expect(s.displacement[98]).toBeCloseTo(h * speed, 10);
  const m = createSparseAncfShell(setup(2, { mass: 0.25 }));
  stepAdaptive(m, h, {
    relativeTolerance: 0.002,
    velocityTolerance: 1e-5,
    displacementTolerance: 2.5e-9,
  });
  expect(m.velocity[98]).toBeCloseTo(-0.1 * Math.sin(200 * h), 5);
  expect(m.displacement[98]).toBeCloseTo(-0.0005 * (1 - Math.cos(200 * h)), 7);
  const tool = createSparseAncfShell(setup(2));
  tool.prescribed[98] = 0.105;
  expect(() => stepSparseAncfShell(tool, h)).toThrow(/swept/);
  expect(tool.time).toBe(0);
  expect(peak(tool.displacement)).toBe(0);
  expect(peak(tool.reaction)).toBe(0);
}, 30000);
it('differentiates the complete mixed stick, slip and damping residual, including angular transfer', () => {
  for (const [pose, patches] of [
    [0, 'triangles'],
    [3, 'connected'],
    [4, [[2], [1], [0]]],
  ] as const) {
    const opts = setup(
      pose,
      { patches, mass: 0.25, center: [0.003, 0, 0] },
      {
        normalDamping: 4,
        friction: 0.15,
        shearDamping: 8,
        shearStiffness: 400,
        surface: pose === 0 ? 'triangles' : 'hermite',
      }
    );
    const d = createAncfShell(opts),
      s = createSparseAncfShell(opts);
    const h = 0.001;
    const q = d.rest.map((_, i) => 1e-4 * Math.sin(0.3 * i)),
      v = q.map((_, i) => 0.31 * Math.cos(0.21 * i));
    const i = s.sphereContact!.spheres[0]!.dof;
    v.set([0.8, 0.15, 0.03, 3, 6, -4], i);
    const a = ancfShellContactResponse(d, q, h, v),
      b = sparseAncfShellContactResponse(s, q, h, v);
    expect(a.points.length).toBe(pose === 4 ? 3 : 2);
    expect(diff(a.load, b.load)).toBeLessThan(1e-11);
    expect(a.frictionPower).toBeGreaterThan(0);
    expect(a.dampingPower).toBeGreaterThan(0);
    const net = ancfShellResultant(s, b.load, [0.2, 0.3, 0.6], q);
    expect(peak(net.force)).toBeLessThan(1e-11);
    expect(peak(net.moment)).toBeLessThan(1e-10);
    const dir = Array.from(q, (_, j) => Math.sin(0.39 * j));
    const probe = (e: number) =>
      ancfShellContactResponse(
        d,
        q.map((x, j) => x + e * dir[j]!),
        h,
        v.map((x, j) => x + (e * dir[j]!) / h)
      );
    const eps = 2e-8,
      p = probe(eps),
      n = probe(-eps);
    const fd = p.load.map((x, j) => (x - n.load[j]!) / (2 * eps));
    const exact = a.tangent.map((row) => dot(row, dir));
    expect(diff(exact, b.tangent.matvec(dir))).toBeLessThan(1e-8);
    expect(diff(exact, fd) / peak(exact)).toBeLessThan(2e-6);
    const energy = (dt: number) =>
      ancfShellContactResponse(
        d,
        q.map((x, j) => x + dt * v[j]!)
      ).pressureEnergy;
    expect(
      dot(v, a.load) + (energy(1e-7) - energy(-1e-7)) / 2e-7 + a.frictionPower + a.dampingPower
    ).toBeCloseTo(0, 6);
  }
}, 30000);
it('requires disjoint nonempty patch definitions and compatible geometry', () => {
  for (const patches of [
    [],
    [[]],
    [[0, 1], [1]],
    [[1, 1]],
    [[3]],
    [[0.2]],
    'triangles',
    'bad',
    null,
    [undefined],
  ])
    expect(() => createAncfShell(setup(2, { patches: patches as AncfShellPatches }))).toThrow();
  expect(() => createAncfShell(setup(2, { elements: [0], patches: [[1]] }))).toThrow();
});

const records = (name: string) =>
  readFileSync(new URL('fixtures/chrono-3443-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((x) => x.split(',').map(Number));
it('matches Chrono 10 independent triangles at the diagonal, across a seam, inside a slot, a V and a three-way corner', () => {
  const rows = records('patches');
  expect(rows).toHaveLength(60);
  let force = 0,
    torque = 0;
  for (let pose = 0; pose < 5; pose++) {
    const s = createSparseAncfShell(
      setup(
        pose,
        { patches: 'triangles', mass: 0.25 },
        { surface: 'triangles', shearStiffness: 7500, friction: 0.22 }
      )
    );
    const i = s.shellNodes * 12;
    for (const r of rows.filter((row) => row[0] === pose)) {
      const vt = r[1]!;
      const u = s.displacement.slice(),
        v = s.velocity.slice();
      u.set([r[2]!, 0, r[3]!], i);
      v.set([vt, 0.4 * vt, -0.5 * vt, 10 * vt, -6 * vt, 4 * vt], i);
      const result = sparseAncfShellContactResponse(s, u, 0.0005, v);
      expect(result.points).toHaveLength(r[5]!);
      for (const p of result.points) expect(p.patch).toBe(2 * p.element + p.triangle!);
      force = Math.max(force, diff(result.load.subarray(i, i + 3), r.slice(12, 15)));
      const angular = r
        .slice(15, 18)
        .map((omega, k) => (omega - v[i + 3 + k]!) * ((0.4 * 0.25 * 0.025 ** 2) / 0.0005));
      torque = Math.max(torque, diff(result.load.subarray(i + 3, i + 6), angular));
    }
  }
  expect(force).toBeLessThan(4e-4);
  expect(torque).toBeLessThan(1e-5);
}, 30000);
it('approaches native release of the sphere and both freely moving inclined panels under refinement', () => {
  const rows = records('release');
  expect(rows).toHaveLength(10);
  let previous = [0.00023, 0.044, 0.00068];
  for (const rate of [1, 2]) {
    const s = createSparseAncfShell(
      setup(
        3,
        { mass: 0.25, center: [0.002, 0.001, 0.002], velocity: [0.1, 0, -0.15] },
        { surface: 'triangles' },
        false
      )
    );
    const i = s.shellNodes * 12,
      errors = [0, 0, 0];
    const impulse = () => Float64Array.from(s.massMatrix.matvec(Array.from(s.velocity)));
    const momentum = () => ancfShellResultant(s, impulse());
    const initial = momentum();
    for (const r of rows.filter((row) => row[1] === rate)) {
      for (let k = 0; k < rate; k++) {
        const before = impulse();
        stepSparseAncfShell(s, 0.0005 / rate, { relativeTolerance: 1e-9, absoluteTolerance: 1e-8 });
        // Compare impulses at the common endpoint lever arms of this step.
        const change = impulse().map((v, j) => v - before[j]!);
        expect(peak(ancfShellResultant(s, change).moment)).toBeLessThan(1e-9);
      }
      const q = s.rest.map((x, j) => x + s.displacement[j]!);
      const nodes = Array.from({ length: 8 }, (_, n) =>
        Array.from(q.subarray(12 * n, 12 * n + 3))
      ).flat();
      errors[0] = Math.max(errors[0]!, diff(q.subarray(i, i + 3), r.slice(5, 8)));
      errors[1] = Math.max(errors[1]!, diff(s.velocity.subarray(i, i + 3), r.slice(8, 11)));
      errors[2] = Math.max(errors[2]!, diff(nodes, r.slice(17, 41)));
    }
    expect(diff(momentum().force, initial.force)).toBeLessThan(1e-9);
    // Backward Euler conserves linear momentum exactly. Angular momentum
    // has the position-rate integration error of the implicit update.
    expect(diff(momentum().moment, initial.moment)).toBeLessThan(1e-4);
    for (const [j, error] of errors.entries()) expect(error).toBeLessThan(previous[j]!);
    previous = errors;
  }
}, 30000);

it('resolves both native diagonal contacts on the original inclined panel with independent triangle friction', () => {
  const o = setup(
    0,
    { patches: 'triangles', mass: 0.25 },
    { surface: 'triangles', friction: 0.22, shearStiffness: 7500 }
  );
  const s = createSparseAncfShell({
    ...o,
    nodes: (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(([x, y]) => ({
      position: [x, y, 0.16 * x * y],
      gradientX: [1, 0, 0.16 * y],
      gradientY: [0, 1, 0.16 * x],
      gradientZ: [0, 0, 1],
    })),
  });
  const rows = records('contact').filter((r) => r[7] === 2);
  expect(rows).toHaveLength(6);
  for (const r of rows) {
    const u = s.displacement.slice(),
      v = s.velocity.slice();
    u.set(r.slice(3, 6), 48);
    v[48] = r[2]!;
    const result = sparseAncfShellContactResponse(s, u, 0.0005, v);
    expect(result.points.map((p) => p.triangle)).toEqual([0, 1]);
    expect(diff(result.load.subarray(48, 51), r.slice(14, 17))).toBeLessThan(5e-5);
    expect(
      diff(
        result.load.subarray(51, 54),
        r.slice(20, 23).map((w) => w * ((0.4 * 0.25 * 0.025 ** 2) / 0.0005))
      )
    ).toBeLessThan(3e-6);
    expect(peak(ancfShellResultant(s, result.load, [0, 0, 0], u).moment)).toBeLessThan(1e-10);
  }
});
