import { it, expect } from 'bun:test';
import {
  quaternionFromAxisAngle as axis,
  quaternionMultiply as multiply,
  quaternionRotate as rotate,
} from '@danielsimonjr/mathts-functions';
import {
  createWorld,
  addBody,
  getAngularVelocity,
  getLinearVelocity,
  checksum,
  createShellCoupling,
  stepCoupledShell,
  createSpatialShell,
  createSparseSpatialShell,
  spatialShellResponse,
  sparseSpatialShellResponse,
  solveSpatialShell,
  stepSpatialShell,
  stepAdaptive,
  loadContinuum,
  serializeContinuum,
  type SpatialShellOptions,
  type ShellSphereContact,
} from '../src/index';
const fixed = Array<boolean>(6).fill(true);
const panel = { nodes: [0, 1, 2, 3], young: 60000, poisson: 0.2, thickness: 0.05, density: 40 };
function setup(
  position: number[],
  halfAxis: readonly number[],
  opt: Partial<ShellSphereContact> = {},
  warped = false,
  probe = false
): SpatialShellOptions {
  const support = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([x, y]) => ({
    position: [x!, y!, warped ? 0.2 * (x! - 0.5) * (y! - 0.5) : 0],
    fixed,
  }));
  return {
    nodes: [...support, probe ? { position, fixed } : { position, mass: 0.25, inertia: 0.002 }],
    elements: [panel],
    sphereContact: {
      normalStiffness: 5000,
      spheres: [{ node: 4, radius: 0.025, halfAxis }],
      ...opt,
    },
  };
}

const tilted = [0.08, 0.02, 0.06],
  location = [0.68, 0.58, 0.102];
const edge = [0.16, 0.02, 0.04];
const saddle = [0.25, -0.25, 0];
for (const [name, position, halfAxis, surface, feature, part] of [
  ['tilted end cap', location, tilted, 'bilinear', 'face', 'cap'],
  ['side and free edge', [-0.03, 0.44, 0.042], edge, 'triangles', 'edge', 'barrel'],
  ['side and free corner', [-0.014, -0.02, 0.04], [0.14, -0.12, 0], 'bilinear', 'corner', 'barrel'],
  ['saddle tangent', [0.48, 0.52, 0.044], saddle, 'bilinear', 'face', 'barrel'],
] as const)
  it(
    'differentiates forces, shear and applied couples on a ' + name,
    () => {
      const warped = name === 'saddle tangent';
      const slip = name === 'side and free corner';
      const p = setup(
        [...position],
        halfAxis,
        { surface, friction: slip ? 0.002 : 0.25, shearStiffness: 2500, normalDamping: 20 },
        warped
      );
      const s = createSpatialShell(p),
        sparse = createSparseSpatialShell(p);
      const u = s.displacement.slice(),
        q = s.rotation.slice();
      u.set([0.0005, -0.0004, -0.001], 12);
      q.set(axis([0.2, 0.5, 0.6], 0.001), 16);
      const r = spatialShellResponse(s, u, q, 0, 0, 0.005);
      const csr = sparseSpatialShellResponse(sparse, u, q, 0, 0, 0.005);
      const point = r.sphereContact!.points[0]!;
      expect(point.spine!.feature).toBe(part);
      expect(point.feature).toBe(feature);
      expect(csr.internal).toEqual(r.internal);
      let error = 0;
      for (let col = 0; col < 30; col++) {
        const i = Math.floor(col / 6),
          k = col % 6;
        function trial(h: number) {
          const x = u.slice(),
            w = q.slice();
          if (k < 3) x[3 * i + k]! += h;
          else {
            const delta = axis(
              [0, 1, 2].map((m) => (m === k - 3 ? 1 : 0)),
              h
            );
            w.set(multiply(delta, Array.from(q.subarray(4 * i, 4 * i + 4))), 4 * i);
          }
          return spatialShellResponse(s, x, w, 0, 0, 0.005).internal;
        }
        const h = 1e-7,
          a = trial(h),
          b = trial(-h);
        for (let row = 0; row < 30; row++) {
          const t = r.tangent[row]![col]!;
          expect(csr.tangent.get(row, col)).toBeCloseTo(t, 7);
          error = Math.max(error, Math.abs(t - (a[row]! - b[row]!) / (2 * h)));
        }
      }
      expect(point.shear!.state).toBe(slip ? 'slip' : 'stick');
      expect(error).toBeLessThan(0.0001);
      const f = [0, 0, 0],
        m = [0, 0, 0];
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3,
            l = (k + 2) % 3;
          f[k]! += r.internal[6 * i + k]!;
          m[k]! +=
            r.internal[6 * i + 3 + k]! +
            (s.rest[3 * i + j]! + u[3 * i + j]!) * r.internal[6 * i + l]! -
            (s.rest[3 * i + l]! + u[3 * i + l]!) * r.internal[6 * i + j]!;
        }
      expect(Math.hypot(...f, ...m)).toBeLessThan(1e-9);
    },
    90000
  );

it('finds the exact oblique tangent on a warped saddle with clear caps', () => {
  const p = setup([0.48, 0.52, 0.044], saddle, {}, true),
    s = createSpatialShell(p);
  const r = spatialShellResponse(s);
  const point = r.sphereContact!.points[0]!;
  // Checking either spherical cap alone would entirely miss this hit.
  for (const sign of [1, -1]) {
    const end = [0.48, 0.52, 0.044].map((x, k) => x + sign * saddle[k]!);
    const cap = setup(end, saddle, { spheres: [{ node: 4, radius: 0.025 }] }, true);
    expect(spatialShellResponse(createSpatialShell(cap)).sphereContact!.points).toHaveLength(0);
  }
  expect(point.spine!.parameter).toBeCloseTo(0.02 / 0.25, 11);
  expect(point.spine!.feature).toBe('barrel');
  expect(point.targetPoint[0]).toBeCloseTo(0.5, 11);
  expect(point.targetPoint[1]).toBeCloseTo(0.5, 11);
  expect(point.normalForce).toBeCloseTo(30, 9);
  expect(r.internal[27]).toBeCloseTo(0.6, 9);
  expect(r.internal[28]).toBeCloseTo(0.6, 9);
});
it('centers the closest interval on a partial parallel overlap and deduplicates shared diagonals', () => {
  for (const surface of ['bilinear', 'triangles'] as const) {
    for (const sign of [1, -1]) {
      const p = setup([-0.03, 0.44, 0.042], [0.16 * sign, 0, 0], { surface });
      const r = spatialShellResponse(createSpatialShell(p));
      const point = r.sphereContact!.points[0]!;
      expect(point.spine!.feature).toBe('parallel');
      expect(point.spine!.position[0]).toBeCloseTo(0.065, 11);
      expect(point.normalForce).toBeCloseTo(40, 9);
      expect(r.internal[28]).toBeCloseTo(0.095 * 40, 9);
      const c = setup([0.5, 0.5, 0.042], [0.12 * sign, 0, 0], { surface });
      const t = spatialShellResponse(createSpatialShell(c));
      expect(t.sphereContact!.points).toHaveLength(1);
      expect(t.internal[28]).toBeCloseTo(0, 10);
    }
  }
});

it('carries the active barrel point, shear memory and wrench through a common rigid motion', () => {
  const s = createSpatialShell(
    setup([-0.03, 0.44, 0.042], edge, { friction: 0.4, shearStiffness: 2000 }, false, true)
  );
  s.prescribed[25] = 0.0004;
  solveSpatialShell(s);
  const before = s.lastSphereContact!,
    first = before.points[0]!;
  expect(first.shear!.state).toBe('stick');
  const u = s.displacement.slice(),
    q = s.rotation.slice(),
    turn = axis([2, -3, 1], 2.3);
  for (let i = 0; i < 5; i++) {
    const x = [0, 1, 2].map((k) => s.rest[3 * i + k]! + u[3 * i + k]!);
    u.set(
      rotate(turn, x).map((v, k) => v + 2 - s.rest[3 * i + k]!),
      3 * i
    );
    q.set(turn, 4 * i);
  }
  const after = spatialShellResponse(s, u, q).sphereContact!,
    point = after.points[0]!;
  expect(point.spine!.parameter).toBeCloseTo(first.spine!.parameter, 11);
  expect(after.elastic).toBeCloseTo(before.elastic, 10);
  expect(after.frictionDissipation).toBeCloseTo(before.frictionDissipation, 10);
  const expected = rotate(turn, first.force);
  for (let i = 0; i < 3; i++) expect(point.force[i]).toBeCloseTo(expected[i]!, 9);
});

it('rejects a pure rotational strike between clear poses and recovers with substeps', () => {
  const a = 0.1 / Math.sqrt(2);
  const s = createSpatialShell(
    setup([0.5, 0.5, 0.14], [a, 0, -a], { normalDamping: 20 }, false, true)
  );
  s.prescribed[28] = Math.PI / 2;
  expect(spatialShellResponse(s).sphereContact!.points).toHaveLength(0);
  const before = structuredClone(s);
  expect(() => stepSpatialShell(s, 0.02)).toThrow(/swept/);
  expect(s).toEqual(before);
  stepSpatialShell(s, 0.02, { steps: 16 });
  expect(s.lastSphereContact!.points).toHaveLength(0);
  expect(s.lastSphereContact!.dampingDissipation).toBeGreaterThan(0);
});

it('applies the full moving axial lever and frictional couple to a World body, with rollback', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const velocity = [0.1, 0, -0.2],
    mass = 0.25,
    inertia = 0.002;
  const body = addBody(world, {
    type: 'dynamic',
    position: location,
    mass,
    inertia: [inertia, inertia, inertia],
    linearVelocity: velocity,
  });
  const p = setup(location, tilted, { friction: 0.25, shearStiffness: 2500 }, false, true);
  const shell = createSparseSpatialShell(p);
  const coupling = createShellCoupling(world, shell, [{ body, node: 4 }]);
  const dt = 0.0005,
    before = checksum(world),
    state = structuredClone(shell);
  expect(() => stepCoupledShell(coupling, dt, { maxIterations: 1 })).toThrow(/converge/);
  expect(checksum(world)).toBe(before);
  expect(shell).toEqual(state);
  const load = stepCoupledShell(coupling, dt).loads[0]!;
  const v = getLinearVelocity(world, body),
    spin = getAngularVelocity(world, body);
  expect(load.torque[1]).toBeGreaterThan(3);
  expect(load.force[0]).toBeLessThan(0);
  for (let k = 0; k < 3; k++) {
    expect(v[k]).toBeCloseTo(velocity[k]! + (dt * load.force[k]!) / mass, 7);
    expect(spin[k]).toBeCloseTo((dt * load.torque[k]!) / inertia, 6);
    expect(shell.reaction[k + 27]).toBeCloseTo(-load.torque[k]!, 8);
  }
}, 60000);

it('round-trips a finite spine through JSON and YAML and preserves dense and sparse adaptive motion', () => {
  const options = setup(location, tilted);
  let reference = 0;
  for (const format of ['json', 'yaml'] as const) {
    const type = format === 'json' ? 'spatial-shell' : 'sparse-spatial-shell';
    const s = loadContinuum(serializeContinuum({ version: 1, type, options }, format), format);
    if (s.type !== 'spatial-shell' && s.type !== 'sparse-spatial-shell')
      throw new Error('Expected sphere contact shell');
    expect(s.sphereContact!.spheres[0]!.halfAxis).toEqual(tilted);
    const result = stepAdaptive(s, 0.001, {
      relativeTolerance: 0.01,
      velocityTolerance: 0.005,
      angularVelocityTolerance: 0.01,
    });
    expect(result.method).toBe('backward-euler');
    expect(s.velocity[28]).toBeGreaterThan(1);
    if (format === 'json') reference = s.velocity[28]!;
    else expect(s.velocity[28]).toBeCloseTo(reference, 9);
  }
}, 90000);
it('validates geometry and requires an explicit rotary inertia for a massive capsule', () => {
  for (const bad of [
    [0, 0, 0],
    [Infinity, 0, 0],
    [1, 2],
    [NaN, 1, 0],
  ])
    expect(() => createSpatialShell(setup(location, bad))).toThrow();
  const p = setup(location, tilted);
  expect(() =>
    createSpatialShell({
      ...p,
      nodes: [...p.nodes.slice(0, 4), { position: location, mass: 0.25 }],
    })
  ).toThrow(/inertia/);
});
